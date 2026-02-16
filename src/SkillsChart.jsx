import React from 'react';
import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, Cell, LabelList } from 'recharts';

export function SkillsChart({ jobs }) {
    if (!jobs || jobs.length === 0) return <p>טוען נתונים...</p>;

    const experienceOrder = [
        "Fresher", "Entry-Level", "Junior", "Mid-Level",
        "Mid-level", "Mid-Senior", "Mid-Senior Level",
        "Senior", "Senior-Level", "Experienced", "Lead"  ];

    // חישוב ממוצע כישורים לכל רמת ניסיון
    const experienceMap = {};
    jobs.forEach(job => {
        const level = job.ExperienceLevel;
        const count = job.Skills?.length || 0;

        if (!experienceMap[level]) {
            experienceMap[level] = { total: 0, count: 0 }; }
        experienceMap[level].total += count;
        experienceMap[level].count += 1;
    });

    //הפיכת אובייקט למערך, חישוב ממוצע, והמרת הערך למספר
    const chartData = Object.entries(experienceMap)
        .map(([level, data]) => ({
            experience: level,
            avgSkills: Number((data.total / data.count).toFixed(1))
        }))
        //מיון לפי experienceOrder
        .sort(
            (a, b) =>
                experienceOrder.indexOf(a.experience) -
                experienceOrder.indexOf(b.experience)
        );

    //הגדרת צבעים לעמודות
    const getGroupColor = (level) => {
        if (["Fresher", "Entry-Level", "Junior"].includes(level)) return "#a3cff9";
        if (["Mid-Level", "Mid-level", "Mid-Senior", "Mid-Senior Level"].includes(level)) return "#4d94ff";
        return "#003D99";
    };

    //הגרף עצמו
    return (
        <ResponsiveContainer width="100%" height={600}>
            <ComposedChart data={chartData} margin={{ top: 20, right: 40, left: 20, bottom: 160 }} style={{ outline: 'none' }}>
                <CartesianGrid strokeDasharray="3 3" />
                {/* ציר X – רמות ניסיון */}
                <XAxis dataKey="experience" type="category" tick={{ fontSize: 12 }}/>
                {/* ציר Y – ממוצע כישורים */}
                <YAxis type="number" />
                <Tooltip labelFormatter={(value) => `Level: ${value}`}/>
                <Bar dataKey="avgSkills" barSize={30} name="Average Skills">
                    {chartData.map((entry, index) => (
                        <Cell /*צבעים שונים לכל עמודה*/
                            key={`cell-${index}`}
                            fill={getGroupColor(entry.experience)}
                        />
                    ))}
                    <LabelList /*הצגה של הממוצע מעל העמודה*/
                        dataKey="avgSkills"
                        position="top"
                    />
                </Bar>
                {/* קו מגמה */}
                <Line type="monotone" dataKey="avgSkills" stroke="#f43f5e" tooltipType="none"
                      strokeWidth={3} dot={{ r: 5, fill: '#f43f5e' }}/>
                //שימוש בforeignObject בשביל לעצב את הבועה בתוך הגרף
                <foreignObject x="10%" y="430" width="80%" height="200">
                    {/*  תווית זיהוי בשביל להכניס html לCanvas*/}
                    <div xmlns="http://www.w3.org/1999/xhtml" className="simple-bubble-below">
                        <b>מסתבר שעם הוותק מגיע התיאבון:</b>
                        ככל שעולים בניסיון, הדרישות נערמות כל כך גבוה, שתצטרכו עגלת סופר כפולה רק כדי להצליח להכניס את כל המיומנויות לסל. 🛒
                    </div>
                </foreignObject>

            </ComposedChart>
        </ResponsiveContainer>

    );
}
