import './App.css'
import { useState, useEffect } from 'react'
import { SkillsChart } from './SkillsChart';
import { ExperienceLevels } from './ExperienceLevels.jsx';
import { SkillsGraph } from './SkillsGraph.jsx';
import  photo from './images.jfif';

function App() {
    const [job_dataset, setData] = useState([]);
    const [step, setStep] = useState(1);

    useEffect(() => {
        fetch('/job_dataset.json')
            .then(res => res.json())
            .then(data => setData(data));
    }, []);

    return (
        <>
            <>
                {step === 1 && (
                    <div className="dashboard-card animate-fade-in">
                        <h1 className="app-header">כמות כישורים ממוצעת לרמת ניסיון</h1>
                        <div className="chart-wrapper" style={{ width: '100%', position: 'relative' }}>
                            <SkillsChart jobs={job_dataset} />
                            <img src={photo} alt="תיאור התמונה" className="robot-image"/>
                        </div>
                        <button className="btn1" onClick={() => setStep(2)}>
                            🤖 ?אז איך הבינה המלאכותית נכנסת לסיפור
                        </button>
                    </div>
                )}
                {step === 2 && (
                    <div className="dashboard-card animate-fade-in">
                        <h1 className="app-header"> כישורים ובינה מלאכותית בקבוצות לפי ניסיון</h1>
                        <div className="chart-wrapper" style={{ width: '100%', position: 'relative' }}>
                            <ExperienceLevels jobs={job_dataset}/>
                            <img src={photo} alt="תיאור התמונה" className="robot-image"/>
                        </div>
                        <button className="btn1" onClick={() => setStep(3)}>
                            חקור בעצמך את המיומנויות
                        </button>
                    </div>
                )}
                {step === 3 && (
                    <div className="dashboard-card animate-fade-in">
                        <h1 className="app-header">רשת הקשרים בין כישורים</h1>
                        <div className="chart-wrapper" style={{ width: '100%', position: 'relative' }}>
                            <SkillsGraph jobs={job_dataset}/>
                            <img src={photo} alt="תיאור התמונה" className="robot-image robot-step-3"/>
                        </div>
                        <button className="btn3" onClick={() => setStep(1)}>
                            חזור להתחלה
                        </button>
                    </div>
                )}
            </>
        </>
    );
}

export default App;