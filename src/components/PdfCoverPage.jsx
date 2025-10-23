import React from 'react';

const PdfCoverPage = ({ title }) => {
  return (
    <div className="print-only">
      <div className="pdf-cover-page">
        <div className="cover-content">
          <h1 className="cover-title">{title}</h1>
          <p className="cover-subtitle">An AI-Generated Guide by QuadraiLearn</p>
        </div>
        <div className="cover-footer">
          Generated on: {new Date().toLocaleDateString()}
        </div>
      </div>
    </div>
  );
};

export default PdfCoverPage;