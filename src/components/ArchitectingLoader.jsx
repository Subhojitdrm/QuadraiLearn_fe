// src/components/ArchitectingLoader.jsx
import React, { useState, useEffect } from 'react';
import { Typography, Spin } from 'antd';
import { ApartmentOutlined } from '@ant-design/icons';
import { motion, AnimatePresence } from 'framer-motion';
import './ArchitectingLoader.css';

const quotes = [
  "The first draft of anything is shit. - Ernest Hemingway",
  "A well-architected book is a beacon of knowledge.",
  "Patience is a virtue, especially when waiting for an AI to write a book.",
  "Crafting the structure of your book, one chapter at a time.",
  "The journey of a thousand pages begins with a single outline.",
  "Organizing thoughts into a coherent structure... please wait.",
  "The secret of getting ahead is getting started. - Mark Twain",
  "Building the blueprint for your masterpiece...",
];

const ArchitectingLoader = () => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex(prevIndex => (prevIndex + 1) % quotes.length);
    }, 4000); // Change quote every 4 seconds

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="architecting-loader">
      <div className="architecting-loader-icon">
        <Spin indicator={<ApartmentOutlined style={{ fontSize: 32 }} spin />} />
      </div>
      <h3>Architecting outline…</h3>
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.5 }}
        >
          <Typography.Paragraph className="architecting-quote">
            "{quotes[index]}"
          </Typography.Paragraph>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default ArchitectingLoader;