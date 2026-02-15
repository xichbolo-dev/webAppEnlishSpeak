// src/App.tsx - Phiên bản mới: Khi nhấn Start thì đoạn văn bản được đẩy lên đầu trang (ẩn textarea, hiển thị 3 câu luyện tập ở trên cùng)
import { useState, useRef, useEffect } from 'react';
import difficultWords from './difficultWords.json';

function App() {
  const [textInput, setTextInput] = useState('');
  const [sentences, setSentences] = useState<string[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState<number | null>(null);
  const [currentRound, setCurrentRound] = useState(0);
  const totalRounds = 9;
  const [speechRate, setSpeechRate] = useState(0.8);
  const [fontSize, setFontSize] = useState(28);

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const checkRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const splitIntoSentences = (text: string): string[] => {
    if (!text.trim()) return [];
    const regex = /([^.!?]+[.!?]+(\s|$))/g;
    return (text.match(regex) || []).map(s => s.trim()).filter(Boolean);
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    setTextInput(newText);
    setSentences(splitIntoSentences(newText));
    if (isPlaying) stopPractice();
  };

  const speak = (text: string) => {
    window.speechSynthesis.cancel();
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = speechRate;
    utterance.volume = 1;
    utterance.pitch = 1;

    window.speechSynthesis.speak(utterance);
  };

  const testTTS = () => {
    speak("This is a test sentence from the app. Hello world.");
  };

  const startPractice = () => {
    if (sentences.length === 0) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.cancel();

    setIsPlaying(true);
    setCurrentRound(1);
    setCurrentIndex(0);
  };

  const stopPractice = () => {
    window.speechSynthesis.cancel();
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (checkRef.current) clearInterval(checkRef.current);
    setIsPlaying(false);
    setCurrentIndex(null);
    setCurrentRound(0);
  };

  useEffect(() => {
    if (isPlaying && currentIndex !== null) {
      readSentence(currentIndex);
    }
  }, [isPlaying, currentIndex, currentRound]);

  const readSentence = (index: number) => {
    if (!isPlaying || index >= sentences.length) return;

    setCurrentIndex(index);
    speak(sentences[index]);

    const estimatedTime = Math.max(2000, sentences[index].length * 80 / speechRate + 1500);

    let elapsed = 0;
    checkRef.current = setInterval(() => {
      elapsed += 300;
      if (!window.speechSynthesis.speaking) {
        clearInterval(checkRef.current!);
        checkRef.current = null;

        let nextIndex = index + 1;
        let nextRound = currentRound;

        if (nextIndex >= sentences.length) {
          nextIndex = 0;
          nextRound += 1;
          if (nextRound > totalRounds) {
            stopPractice();
            return;
          }
          setCurrentRound(nextRound);
        }

        setCurrentIndex(nextIndex);
      }

      if (elapsed > estimatedTime * 2) {
        window.speechSynthesis.cancel();
        clearInterval(checkRef.current!);
        checkRef.current = null;
      }
    }, 300);
  };

  const visibleSentences = () => {
    if (currentIndex === null) return sentences.slice(0, 3);
    const start = Math.max(0, currentIndex - 1);
    const end = Math.min(sentences.length, currentIndex + 2);
    return sentences.slice(start, end);
  };

  const renderSentenceWithTranslation = (sentence: string, sentenceIndex: number) => {
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let keyCounter = 0;

    const wordRegex = /\b[\w']+\b/g;

    let match;
    while ((match = wordRegex.exec(sentence)) !== null) {
      const word = match[0];
      const start = match.index;
      const end = start + word.length;

      if (start > lastIndex) {
        parts.push(<span key={`${sentenceIndex}-t${keyCounter++}`}>{sentence.slice(lastIndex, start)}</span>);
      }

      const cleanWord = word.toLowerCase().replace(/'s$/, '').replace(/[^\w]/g, '');
      const translation = (difficultWords as Record<string, string>)[cleanWord];

      if (translation && cleanWord.length > 2) {
        parts.push(
          <span key={`${sentenceIndex}-w${keyCounter++}`}>
            <strong style={{ color: '#d32f2f' }}>{word}</strong>
            <span style={{ color: '#d32f2f', fontWeight: 'bold', backgroundColor: '#ffebee', padding: '2px 4px', borderRadius: '3px' }}>
              ({translation})
            </span>
          </span>
        );
      } else {
        parts.push(<span key={`${sentenceIndex}-w${keyCounter++}`}>{word}</span>);
      }

      lastIndex = end;
    }

    if (lastIndex < sentence.length) {
      parts.push(<span key={`${sentenceIndex}-tail${keyCounter++}`}>{sentence.slice(lastIndex)}</span>);
    }

    return parts;
  };

  return (
    <div className="app">
      <div className="sentence-list" ref={listRef} style={{ fontSize: `${fontSize}px`, maxHeight: '70vh', overflowY: 'auto', border: '1px solid #ddd', padding: '15px', borderRadius: '8px', background: '#f9f9f9' }}>
        {visibleSentences().map((sent, relativeIdx) => {
          const globalIdx = currentIndex === null ? relativeIdx : currentIndex - 1 + relativeIdx;
          const isActive = globalIdx === currentIndex;
          return (
            <div
              key={globalIdx}
              id={`sent-${globalIdx}`}
              style={{
                marginBottom: '16px',
                padding: '12px',
                borderRadius: '8px',
                background: isActive ? '#fffacd' : 'white',
                boxShadow: isActive ? '0 4px 12px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.3s ease',
                opacity: isActive ? 1 : 0.8,
              }}
            >
              {renderSentenceWithTranslation(sent, globalIdx)}
            </div>
          );
        })}
      </div>
      <h1>Luyện Nghe Nói Tiếng Anh</h1>

      {/* Test TTS luôn hiển thị */}
      <button
        onClick={testTTS}
        style={{ margin: '10px 0', padding: '8px 16px', background: '#2196F3', color: 'white', border: 'none', borderRadius: '5px' }}
      >
        Test TTS
      </button>

      {/* Textarea chỉ hiển thị khi chưa luyện */}
      {!isPlaying && (
        <textarea
          placeholder="Paste đoạn văn tiếng Anh vào đây..."
          value={textInput}
          onChange={handleTextChange}
          rows={8}
          style={{ width: '100%', fontSize: '16px', padding: '10px', marginBottom: '20px' }}
        />
      )}

      <div className="controls" style={{ margin: '20px 0' }}>
        <button
          onClick={isPlaying ? stopPractice : startPractice}
          disabled={sentences.length === 0}
          style={{
            padding: '12px 24px',
            fontSize: '18px',
            background: isPlaying ? '#f44336' : '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
          }}
        >
          {isPlaying ? 'Stop' : 'Start'}
        </button>

        {isPlaying && (
          <div style={{ marginTop: '15px' }}>
            <label>Speed: {speechRate.toFixed(2)}x</label>
            <input
              type="range"
              min="0.4"
              max="1.5"
              step="0.05"
              value={speechRate}
              onChange={(e) => setSpeechRate(Number(e.target.value))}
              style={{ width: '200px', margin: '0 10px' }}
            />
            <label>Font: {fontSize}px</label>
            <input
              type="range"
              min="18"
              max="60"
              step="2"
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              style={{ width: '200px', margin: '0 10px' }}
            />
          </div>
        )}

        {isPlaying && (
          <p style={{ marginTop: '10px', fontWeight: 'bold' }}>
            Round {currentRound}/{totalRounds} - Sentence {currentIndex !== null ? currentIndex + 1 : 0}/{sentences.length}
          </p>
        )}
      </div>

      {/* Danh sách câu hiển thị ở trên cùng khi luyện */}


      {sentences.length === 0 && textInput.trim() && !isPlaying && (
        <p style={{ color: '#ff9800', marginTop: '10px' }}>
          No sentences found. Please paste text with proper punctuation.
        </p>
      )}
    </div>
  );
}

export default App;