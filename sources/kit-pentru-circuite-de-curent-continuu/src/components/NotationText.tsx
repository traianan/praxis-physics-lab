import React, { useEffect, useState } from 'react';

declare global {
  interface Window {
    PraxisI18n?: {
      language?: string;
      tr: (text: string) => string;
    };
  }
}

interface NotationTextProps {
  text: string;
  textEn?: string;
}

const SUBSCRIPT_PATTERN = /_([\p{L}\d]+(?:_[\p{L}\d]+)*)/gu;

export const NotationText: React.FC<NotationTextProps> = ({ text, textEn }) => {
  const [, refresh] = useState(0);

  useEffect(() => {
    const updateLanguage = () => refresh((current) => current + 1);
    window.addEventListener('praxis-language-change', updateLanguage);
    return () => window.removeEventListener('praxis-language-change', updateLanguage);
  }, []);

  const source = window.PraxisI18n?.language === 'en' && textEn ? textEn : text;
  const translated = window.PraxisI18n?.tr(source) ?? source;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  SUBSCRIPT_PATTERN.lastIndex = 0;

  while ((match = SUBSCRIPT_PATTERN.exec(translated)) !== null) {
    if (match.index > lastIndex) parts.push(translated.slice(lastIndex, match.index));
    parts.push(
      <sub className="praxis-subscript" key={`${match.index}-${match[1]}`}>
        {match[1].replaceAll('_', '')}
      </sub>
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < translated.length) parts.push(translated.slice(lastIndex));
  return <>{parts.length ? parts : translated}</>;
};
