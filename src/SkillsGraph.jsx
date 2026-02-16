import React, { useMemo, useRef, useEffect, useState } from 'react';

// Experience level groupings
const groupsMapping = {
    junior: ["Fresher", "Entry-Level", "Junior"],
    mid: ["Mid-Level", "Mid-level", "Mid-Senior", "Mid-Senior Level"],
    senior: ["Senior", "Senior-Level", "Experienced", "Lead"]
};

// Edge styling by experience group
const edgeStyles = {
    senior: { stroke: '#003D99', strokeWidth: 3, priority: 0 },
    mid: { stroke: '#4d94ff', strokeWidth: 3, priority: 1 },
    junior: { stroke: '#a3cff9', strokeWidth: 3, priority: 2 }
};

const GOLD_COLOR = "#FFD700";
const BLACK_COLOR = "#000000";
const TOP_SKILLS_COUNT = 40;

function getExperienceGroup(level) {
    for (const [group, levels] of Object.entries(groupsMapping)) {
        if (levels.includes(level)) return group;
    }
    return null;
}

function isAIJob(job) {
    return job.Keywords?.some(kw => {
        const lower = kw.toLowerCase();
        return /\bai\b/.test(lower) ||
            /\bml\b/.test(lower) ||
            lower.includes('machine learning') ||
            lower.includes('artificial intelligence');
    });
}

function processSkillsData(jobs) {
    const skillMap = new Map();
    const edgeMap = new Map();

    jobs.forEach(job => {
        const skills = job.Skills || [];
        const expGroup = getExperienceGroup(job.ExperienceLevel);
        const aiJob = isAIJob(job);

        skills.forEach(skill => {
            if (!skillMap.has(skill)) {
                skillMap.set(skill, {
                    count: 0, aiCount: 0,
                    juniorCount: 0, midCount: 0, seniorCount: 0,
                    juniorAiCount: 0, midAiCount: 0, seniorAiCount: 0
                });
            }
            const data = skillMap.get(skill);
            data.count += 1;
            if (aiJob) data.aiCount += 1;
            if (expGroup === 'junior') {
                data.juniorCount += 1;
                if (aiJob) data.juniorAiCount += 1;
            }
            if (expGroup === 'mid') {
                data.midCount += 1;
                if (aiJob) data.midAiCount += 1;
            }
            if (expGroup === 'senior') {
                data.seniorCount += 1;
                if (aiJob) data.seniorAiCount += 1;
            }
        });

        for (let i = 0; i < skills.length; i++) {
            for (let j = i + 1; j < skills.length; j++) {
                const edgeKey = [skills[i], skills[j]].sort().join('||');
                if (!edgeMap.has(edgeKey)) {
                    edgeMap.set(edgeKey, { junior: 0, mid: 0, senior: 0 });
                }
                if (expGroup) {
                    edgeMap.get(edgeKey)[expGroup] += 1;
                }
            }
        }
    });

    return { skillMap, edgeMap };
}

function filterTopSkills(skillMap, topN) {
    return [...skillMap.entries()]
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, topN)
        .map(([skill, data]) => ({
            skill,
            ...data
        }));
}

function filterEdges(edgeMap, filteredSkills) {
    const skillSet = new Set(filteredSkills.map(s => s.skill));
    const filtered = [];

    edgeMap.forEach((counts, edgeKey) => {
        const [skillA, skillB] = edgeKey.split('||');
        if (skillSet.has(skillA) && skillSet.has(skillB)) {
            const weight = counts.junior + counts.mid + counts.senior;
            if (weight > 0) {
                filtered.push({ source: skillA, target: skillB, ...counts, weight });
            }
        }
    });

    return filtered;
}

function forceDirectedLayout(nodes, edges, width, height, iterations = 200) {
    const padding = 80;
    const cols = Math.ceil(Math.sqrt(nodes.length));
    const cellWidth = (width - 2 * padding) / cols;
    const cellHeight = (height - 2 * padding) / Math.ceil(nodes.length / cols);

    const positions = nodes.map((node, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        return {
            ...node,
            x: padding + col * cellWidth + cellWidth / 2,
            y: padding + row * cellHeight + cellHeight / 2,
            vx: 0, vy: 0
        };
    });

    const REPULSION = 20000;
    const DAMPING = 0.75;
    const CENTER_PULL = 0.001;

    for (let iter = 0; iter < iterations; iter++) {
        for (let i = 0; i < positions.length; i++) {
            for (let j = i + 1; j < positions.length; j++) {
                let dx = positions[j].x - positions[i].x;
                let dy = positions[j].y - positions[i].y;
                let dist = Math.sqrt(dx * dx + dy * dy) || 1;
                const force = REPULSION / (dist * dist);
                positions[i].vx -= (dx / dist) * force;
                positions[i].vy -= (dy / dist) * force;
                positions[j].vx += (dx / dist) * force;
                positions[j].vy += (dy / dist) * force;
            }
        }
        positions.forEach(p => {
            p.vx += (width / 2 - p.x) * CENTER_PULL;
            p.vy += (height / 2 - p.y) * CENTER_PULL;
            p.x += p.vx; p.y += p.vy;
            p.vx *= DAMPING; p.vy *= DAMPING;
            p.x = Math.max(padding, Math.min(width - padding, p.x));
            p.y = Math.max(padding, Math.min(height - padding, p.y));
        });
    }
    return positions;
}

export function SkillsGraph({ jobs }) {
    const containerRef = useRef(null);
    const svgRef = useRef(null);
    // הגדלת גובה הסטייט ל-750
    const [dimensions, setDimensions] = useState({ width: 900, height: 750 });
    const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
    const [isPanning, setIsPanning] = useState(false);
    const [panStart, setPanStart] = useState({ x: 0, y: 0 });
    const [hoveredNode, setHoveredNode] = useState(null);
    const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

    const [activeFilters, setActiveFilters] = useState({ junior: true, mid: true, senior: true });
    const [aiFilterActive, setAiFilterActive] = useState(false);

    const toggleFilter = (level) => setActiveFilters(prev => ({ ...prev, [level]: !prev[level] }));
    const toggleAiFilter = () => setAiFilterActive(prev => !prev);

    useEffect(() => {
        // עדכון גובה ל-750 ב-Resize
        const update = () => containerRef.current && setDimensions({ width: containerRef.current.offsetWidth, height: 750 });
        update(); window.addEventListener('resize', update); return () => window.removeEventListener('resize', update);
    }, []);

    const { nodes, edges, posMap } = useMemo(() => {
        if (!jobs?.length) return { nodes: [], edges: [], posMap: new Map() };
        const { skillMap, edgeMap } = processSkillsData(jobs);
        const filteredSkills = filterTopSkills(skillMap, TOP_SKILLS_COUNT);
        const filteredEdges = filterEdges(edgeMap, filteredSkills);

        // הגבלת פריסת העיגולים לחלק העליון (dimensions.height - 250)
        const positioned = forceDirectedLayout(filteredSkills, filteredEdges, dimensions.width, dimensions.height - 250);

        return { nodes: positioned, edges: filteredEdges, posMap: new Map(positioned.map(p => [p.skill, { x: p.x, y: p.y }])) };
    }, [jobs, dimensions]);

    const visibleNodes = useMemo(() => {
        const anyFilterOn = activeFilters.junior || activeFilters.mid || activeFilters.senior || aiFilterActive;
        if (!anyFilterOn) return nodes;

        return nodes.filter(node => {
            const levelMatch = (activeFilters.junior && node.juniorCount > 0) ||
                (activeFilters.mid && node.midCount > 0) ||
                (activeFilters.senior && node.seniorCount > 0);

            if (aiFilterActive) {
                const hasAiInActive = (activeFilters.junior && node.juniorAiCount > 0) ||
                    (activeFilters.mid && node.midAiCount > 0) ||
                    (activeFilters.senior && node.seniorAiCount > 0);
                const levelSelected = activeFilters.junior || activeFilters.mid || activeFilters.senior;
                return levelSelected ? (levelMatch && hasAiInActive) : (node.aiCount > 0);
            }
            return levelMatch;
        });
    }, [nodes, activeFilters, aiFilterActive]);

    const sortedEdges = useMemo(() => {
        const anyLevelOn = activeFilters.junior || activeFilters.mid || activeFilters.senior;
        if (!anyLevelOn) return [];

        const expanded = [];
        edges.forEach(edge => {
            ['senior', 'mid', 'junior'].forEach(lvl => {
                if (activeFilters[lvl] && edge[lvl] > 0) {
                    expanded.push({ ...edge, group: lvl });
                }
            });
        });
        return expanded;
    }, [edges, activeFilters]);

    if (!jobs?.length) return <p>טוען נתונים...</p>;

    return (
        <div ref={containerRef} style={{ width: '100%', position: 'relative', fontFamily: 'sans-serif' }}>
            <svg
                ref={svgRef} width={dimensions.width} height={dimensions.height}
                style={{ display: 'block', margin: '0 auto', cursor: isPanning ? 'grabbing' : 'grab', overflow: 'hidden', backgroundColor: '#fff', border: '1px solid #eee', borderRadius: '8px' }}
                onWheel={(e) => {
                    e.preventDefault();
                    const scaleChange = e.deltaY > 0 ? 0.9 : 1.1;
                    const newScale = Math.max(0.5, Math.min(4, transform.scale * scaleChange));
                    setTransform(prev => ({ ...prev, scale: newScale }));
                }}
                onMouseDown={(e) => { setIsPanning(true); setPanStart({ x: e.clientX - transform.x, y: e.clientY - transform.y }); }}
                onMouseMove={(e) => { if (isPanning) setTransform(prev => ({ ...prev, x: e.clientX - panStart.x, y: e.clientY - panStart.y })); }}
                onMouseUp={() => setIsPanning(false)} onMouseLeave={() => setIsPanning(false)}
            >
                <g transform={`translate(${transform.x}, ${transform.y}) scale(${transform.scale})`}>
                    <g>
                        {sortedEdges.map((edge, i) => {
                            const source = posMap.get(edge.source), target = posMap.get(edge.target);
                            if (!source || !target) return null;
                            if (!visibleNodes.some(n => n.skill === edge.source) || !visibleNodes.some(n => n.skill === edge.target)) return null;
                            return (
                                <line key={i} x1={source.x} y1={source.y} x2={target.x} y2={target.y}
                                      stroke={edgeStyles[edge.group].stroke} strokeWidth={2} strokeOpacity={0.6} />
                            );
                        })}
                    </g>
                    <g>
                        {visibleNodes.map((node, i) => (
                            <g key={i} style={{ cursor: 'pointer' }}
                               onMouseEnter={(e) => { setHoveredNode(node); setTooltipPos({ x: e.clientX, y: e.clientY }); }}
                               onMouseLeave={() => setHoveredNode(null)}>
                                <circle cx={node.x} cy={node.y} r={35} fill="#ffffff" stroke={BLACK_COLOR} strokeWidth={2} />
                                <text x={node.x} y={node.y} textAnchor="middle" dominantBaseline="middle" fontSize={9} fill="#333" fontWeight="600">
                                    {node.skill.length > 12 ? node.skill.slice(0, 10) + '...' : node.skill}
                                </text>
                            </g>
                        ))}
                    </g>

                    {/* בועת טקסט במיקום המדויק dimensions.height - 210 */}
                    <foreignObject
                        x={dimensions.width * 0.1}
                        y={dimensions.height - 210}
                        width={dimensions.width * 0.8}
                        height={160}
                    >
                       <div xmlns="http://www.w3.org/1999/xhtml" className="simple-bubble-below">
                            <b style={{ color: '#f43f5e', display: 'block', marginBottom: '4px' }}>
                                חשבתם שמספיק לצבור ניסיון? תחשבו שוב!
                            </b>
                            ה-AI החליט לטרוף את הקלפים בכל רמה מחדש. היום זה כבר לא הניסיון שלכם שבא לידי ביטוי - זו הבינה המלאכותית שמתגנבת לתוך כל משרה ומיומנות והופכת לחלק בלתי נפרד מכל מיומנות.
                        </div>
                    </foreignObject>
                </g>
            </svg>

            {/* Tooltip */}
            {hoveredNode && (
                <div style={{
                    position: 'fixed', left: tooltipPos.x + 15, top: tooltipPos.y - 10,
                    backgroundColor: '#f8f9fa', color: '#000', padding: '12px',
                    borderRadius: '4px', fontSize: '13px', zIndex: 1000,
                    textAlign: 'right', border: '1px solid #ddd',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)', minWidth: '140px'
                }}>
                    <div style={{ fontWeight: 'bold', fontSize: '16px', marginBottom: '4px', textAlign: 'center' }}>{hoveredNode.skill}</div>
                    <hr style={{ border: 'none', borderTop: '1px solid #ccc', margin: '8px 0' }} />
                    <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>סה"כ משרות: {hoveredNode.count}</div>
                    <div style={{ color: '#007bff' }}>Junior: {hoveredNode.juniorCount}</div>
                    <div style={{ color: '#007bff' }}>Mid: {hoveredNode.midCount} {hoveredNode.midAiCount > 0 && <span style={{ color: '#b8860b' }}>(AI: {hoveredNode.midAiCount})</span>}</div>
                    <div style={{ color: '#007bff' }}>Senior: {hoveredNode.seniorCount} {hoveredNode.seniorAiCount > 0 && <span style={{ color: '#b8860b' }}>(AI: {hoveredNode.seniorAiCount})</span>}</div>
                </div>
            )}

            {/* שורת כפתורים */}
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '15px', position: 'relative' }}>
                <div style={{ display: 'flex', gap: '15px', fontSize: '12px' }}>
                    {['senior', 'mid', 'junior'].map(lvl => (
                        <div key={lvl} onClick={() => toggleFilter(lvl)} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', padding: '6px 10px', borderRadius: '4px', backgroundColor: activeFilters[lvl] ? edgeStyles[lvl].stroke : 'transparent', border: `1px solid ${edgeStyles[lvl].stroke}` }}>
                            <div style={{ width: '20px', height: '3px', backgroundColor: edgeStyles[lvl].stroke }}></div>
                            <span style={{ fontWeight: 'bold', color: activeFilters[lvl] ? (lvl==='junior'?'#000':'#fff') : '#000' }}>{lvl.toUpperCase()}</span>
                        </div>
                    ))}
                    <div onClick={toggleAiFilter} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', padding: '6px 10px', borderRadius: '4px', backgroundColor: aiFilterActive ? GOLD_COLOR : 'transparent', border: `1px solid ${GOLD_COLOR}` }}>
                        <div style={{ width: '14px', height: '14px', borderRadius: '50%', backgroundColor: GOLD_COLOR }}></div>
                        <span style={{ fontWeight: 'bold', color: '#000' }}>AI משרות</span>
                    </div>
                </div>

                <div style={{ position: 'absolute', left: '20px', backgroundColor: '#f0f0f0', padding: '6px 12px', borderRadius: '8px', borderLeft: '4px solid #003D99' }}>
                    <div style={{ fontSize: '14px', fontWeight: '800' }}>
                        {visibleNodes.length}/{nodes.length}
                        <span style={{ fontSize: '11px', color: '#666', marginLeft: '5px' }}>
                            ({nodes.length > 0 ? Math.round((visibleNodes.length / nodes.length) * 100) : 0}%)
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}