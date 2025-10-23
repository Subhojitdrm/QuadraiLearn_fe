import React from 'react';

const PdfTableOfContents = ({ chapters }) => {
  // Helper to create a URL-friendly ID from a title
  const slugify = (text) => {
    return text
      .toString()
      .toLowerCase()
      .replace(/\s+/g, '-') // Replace spaces with -
      .replace(/[^\w-]+/g, '') // Remove all non-word chars
      .replace(/--+/g, '-') // Replace multiple - with single -
      .replace(/^-+/, '') // Trim - from start of text
      .replace(/-+$/, ''); // Trim - from end of text
  };

  return (
    <div className="print-only">
      <div className="pdf-toc">
        <h2 className="pdf-toc-title">Table of Contents</h2>
        <ul className="pdf-toc-list">
          {chapters.map((chapter, index) => (
            <li key={chapter.id}>
              <a href={`#${slugify(chapter.title)}`}>
                <span>{index + 1}. {chapter.title}</span>
                {/* Page numbers are hard to calculate dynamically in browser print.
                    This could be a future enhancement with a more powerful PDF library. */}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default PdfTableOfContents;