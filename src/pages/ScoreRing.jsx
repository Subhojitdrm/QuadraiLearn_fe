import React from 'react';

const ScoreRing = ({ score, scoreColor }) => {
  const radius = 25;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="score-ring-container">
      <svg className="score-ring-svg" width="60" height="60" viewBox="0 0 60 60">
        <circle
          className="score-ring-track"
          cx="30"
          cy="30"
          r={radius}
        />
        <circle
          className="score-ring-progress"
          cx="30"
          cy="30"
          r={radius}
          stroke={scoreColor}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="score-ring-text" style={{ color: scoreColor }}>{score}%</span>
    </div>
  );
};

export default ScoreRing;