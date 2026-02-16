import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Cell, LabelList } from 'recharts';

export function ExperienceLevels({ jobs }) {
    const [showAi, setShowAi] = useState(false);

    if (!jobs || jobs.length === 0) return <p>טוען נתונים...</p>;

    const groupsMapping = {
        "Junior (מתחילים)": ["Fresher", "Entry-Level", "Junior"],
        "Mid (דרג ביניים)": ["Mid-Level", "Mid-level", "Mid-Senior", "Mid-Senior Level"],
        "Senior (בכירים)": ["Senior", "Senior-Level", "Experienced", "Lead"]
    };

    const experienceMap = {};
    jobs.forEach(job => {
        const level = job.ExperienceLevel;
        const skillsCount = job.Skills?.length || 0;
        const isAiJob = job.Keywords?.some(kw =>
            /\bai\b/i.test(kw) || kw.toLowerCase().includes('artificial intelligence')
        );

        if (!experienceMap[level]) {
            experienceMap[level] = { totalSkills: 0, count: 0, aiCount: 0 };
        }

        experienceMap[level].totalSkills += skillsCount;
        experienceMap[level].count += 1;
        if (isAiJob) experienceMap[level].aiCount += 1;
    });

    const colors = ["#a3cff9", "#4d94ff", "#003D99"];
    const GOLD_COLOR = "#FFD700";

    const chartData = Object.entries(groupsMapping)
        .map(([groupName, levels], index) => {
            const relevantData = levels.map(lvl => experienceMap[lvl]).filter(Boolean);

            const groupAvg = relevantData.length
                ? relevantData.reduce((a, b) => a + (b.totalSkills / b.count), 0) / relevantData.length
                : 0;

            const totalInGroup = relevantData.reduce((a, b) => a + b.count, 0);
            const aiInGroup = relevantData.reduce((a, b) => a + b.aiCount, 0);
            const aiRatio = totalInGroup ? aiInGroup / totalInGroup : 0;

            return {
                group: groupName,
                avgSkills: Number(groupAvg.toFixed(1)),
                aiBarHeight: Number((groupAvg * aiRatio).toFixed(1)),
                aiPercentLabel: (aiRatio * 100).toFixed(0),
                color: colors[index]
            };
        })
        .filter(d => d.avgSkills > 0);

    return (
        <div style={{ width: '100%', height: 600 }}>
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={-65} margin={{ top: 20, right: 40, left: 20, bottom: 160 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="group" tick={{ fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                    <YAxis hide />

                    {/* העמודה הרגילה */}
                    <Bar dataKey="avgSkills" barSize={80} radius={[10, 10, 0, 0]}>
                        {chartData.map((entry, index) => (
                            <Cell key={`bg-${index}`} fill={entry.color} opacity={0.8} />
                        ))}
                        <LabelList dataKey="avgSkills" position="top" style={{ fontWeight: 'bold', fill: '#1e293b' }} />
                    </Bar>

                    {/* מלבני AI */}
                    {showAi && (
                        <Bar dataKey="aiBarHeight" barSize={50} radius={[5, 5, 0, 0]}>
                            {chartData.map((entry, index) => (
                                <Cell key={`ai-${index}`} fill={GOLD_COLOR} />
                            ))}
                            <LabelList
                                dataKey="aiPercentLabel"
                                content={(props) => {
                                    const { x, y, width, value } = props;
                                    if (value === "0") return null;
                                    return (
                                        <text
                                            x={x + width / 2}
                                            y={y - 10}
                                            fill={GOLD_COLOR}
                                            textAnchor="middle"
                                            fontSize="14"
                                            fontWeight="bold"
                                        >
                                            {value}% AI
                                        </text>
                                    );
                                }}
                            />
                        </Bar>
                    )}

                    {/* בועת דיבור */}
                    {showAi && (
                        <foreignObject x="10%" y="430" width="80%" height="200">
                            <div xmlns="http://www.w3.org/1999/xhtml" className="simple-bubble-below">
                                <b>ככל שעולים בניסיון, המשחק משתנה פעמיים: 📈</b>
                                לא רק שרשימת המיומנויות שלכם הופכת לארוכה יותר, אלא שה-AI מתחיל להשתלט על העסק ותופס נתח מרכזי מהדרישות.
                            </div>
                        </foreignObject>
                    )}
                </BarChart>
            </ResponsiveContainer>

            {/* כפתור שליטה */}
            <div style={{ position: 'relative' }}>
                <button
                    onClick={() => setShowAi(!showAi)}
                    style={{
                        position: 'absolute',
                        left: 99,
                        top: -77,
                        padding: '8px 16px',
                        cursor: 'pointer',
                        borderRadius: '5px',
                        border: '1px solid #ccc',
                        backgroundColor: '#FFD700',
                        pointerEvents: 'auto'
                    }}
                >
                    {showAi ? 'הסתר' : 'AI התחל לחקור את ה'}
                </button>
            </div>

        </div>
    );
}