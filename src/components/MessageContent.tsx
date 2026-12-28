import { useState } from 'react';
import { parseMessageTokens } from '../utils/formatting.ts';

interface MessageContentProps {
  text: string;
  game?: 'ttt' | 'rps' | null;
  onPlayResult?: (summary: string) => void;
}

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function checkWinner(board: string[]): string | null {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return board.every(Boolean) ? 'draw' : null;
}

function TicTacToeCard({ onPlayResult }: { onPlayResult?: (summary: string) => void }) {
  const [board, setBoard] = useState<string[]>(Array(9).fill(''));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const winner = checkWinner(board);

  const play = (idx: number) => {
    if (board[idx] || winner) return;
    const next = [...board];
    next[idx] = turn;
    setBoard(next);
    const w = checkWinner(next);
    if (w) {
      onPlayResult?.(w === 'draw' ? 'Tic-Tac-Toe ended in a draw!' : `${w} won Tic-Tac-Toe!`);
    } else {
      setTurn(turn === 'X' ? 'O' : 'X');
    }
  };

  return (
    <div className="mt-2 p-3 rounded-xl kx-card inline-block">
      <div className="flex items-center justify-between gap-4 mb-2">
        <span className="text-xs font-semibold tracking-wide uppercase text-slate-300">Tic-Tac-Toe</span>
        <span className="text-xs font-mono text-purple-300">
          {winner ? (winner === 'draw' ? 'Draw' : `${winner} Wins`) : `Turn: ${turn}`}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {board.map((cell, i) => (
          <button
            key={i}
            type="button"
            onClick={() => play(i)}
            className="w-11 h-11 rounded-lg bg-white/6 hover:bg-white/14 border border-white/10 text-base font-bold transition cursor-pointer"
          >
            {cell === 'X' ? <span className="text-purple-300">X</span> : cell === 'O' ? <span className="text-cyan-300">O</span> : ''}
          </button>
        ))}
      </div>
      {winner && (
        <button
          type="button"
          onClick={() => {
            setBoard(Array(9).fill(''));
            setTurn('X');
          }}
          className="mt-2 w-full py-1 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 cursor-pointer"
        >
          Play Again
        </button>
      )}
    </div>
  );
}

function RpsCard({ onPlayResult }: { onPlayResult?: (summary: string) => void }) {
  const [result, setResult] = useState<string | null>(null);
  const choices = ['Rock', 'Paper', 'Scissors'] as const;

  const pick = (c: (typeof choices)[number]) => {
    const bot = choices[Math.floor(Math.random() * 3)];
    const outcome =
      c === bot
        ? 'Draw'
        : (c === 'Rock' && bot === 'Scissors') ||
            (c === 'Paper' && bot === 'Rock') ||
            (c === 'Scissors' && bot === 'Paper')
          ? 'You Win!'
          : 'House Wins';
    const summary = `You picked ${c}, house picked ${bot} — ${outcome}`;
    setResult(summary);
    onPlayResult?.(summary);
  };

  return (
    <div className="mt-2 p-3 rounded-xl kx-card inline-block max-w-xs">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-300 mb-2">Rock Paper Scissors</div>
      <div className="flex gap-2">
        {choices.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => pick(c)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/8 hover:bg-white/16 border border-white/10 cursor-pointer transition"
          >
            {c}
          </button>
        ))}
      </div>
      {result && <p className="mt-2 text-xs text-cyan-300">{result}</p>}
    </div>
  );
}

export function MessageContent({ text, game, onPlayResult }: MessageContentProps) {
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<number, boolean>>({});
  const tokens = parseMessageTokens(text);

  return (
    <div className="text-[14.5px] leading-relaxed break-words">
      <p className="whitespace-pre-wrap">
        {tokens.map((tok, i) => {
          if (tok.type === 'bold') return <strong key={i} className="font-semibold text-white">{tok.value}</strong>;
          if (tok.type === 'italic') return <em key={i} className="italic text-slate-200">{tok.value}</em>;
          if (tok.type === 'code') {
            return (
              <code
                key={i}
                className="font-mono text-[12.5px] px-1.5 py-0.5 rounded bg-black/45 border border-white/10 text-cyan-300"
              >
                {tok.value}
              </code>
            );
          }
          if (tok.type === 'spoiler') {
            const on = !!revealedSpoilers[i];
            return (
              <span
                key={i}
                role="button"
                tabIndex={0}
                onClick={() => setRevealedSpoilers((prev) => ({ ...prev, [i]: !prev[i] }))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setRevealedSpoilers((prev) => ({ ...prev, [i]: !prev[i] }));
                  }
                }}
                className={`kx-spoiler ${on ? 'revealed' : ''}`}
                title="Click to reveal spoiler"
              >
                {tok.value}
              </span>
            );
          }
          if (tok.type === 'mention') {
            return (
              <span key={i} className="font-semibold text-purple-300 bg-purple-500/15 px-1 rounded">
                {tok.value}
              </span>
            );
          }
          if (tok.type === 'link' && tok.href) {
            return (
              <a
                key={i}
                href={tok.href}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-cyan-400/70 underline-offset-2 text-cyan-300 hover:text-cyan-200"
              >
                {tok.value}
              </a>
            );
          }
          return <span key={i}>{tok.value}</span>;
        })}
      </p>
      {game === 'ttt' && <TicTacToeCard onPlayResult={onPlayResult} />}
      {game === 'rps' && <RpsCard onPlayResult={onPlayResult} />}
    </div>
  );
}
