import React, { useMemo } from 'react';

interface VietQrSvgProps {
  payload: string;
  className?: string;
}

export const VietQrSvg: React.FC<VietQrSvgProps> = ({
  payload,
  className = 'w-40 h-40 mx-auto bg-white p-2 rounded border border-slate-300 shadow-sm',
}) => {
  const cells = useMemo(() => {
    const size = 25;
    const grid: boolean[][] = Array.from({ length: size }, () =>
      Array(size).fill(false)
    );

    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = isBorder || isInner;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    let seed = 2166136261;
    for (let i = 0; i < payload.length; i++) {
      seed ^= payload.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= size - 8;
        const inBottomLeft = r >= size - 8 && c < 8;
        if (inTopLeft || inTopRight || inBottomLeft) continue;
        if (r === 6 || c === 6) {
          grid[r][c] = (r + c) % 2 === 0;
          continue;
        }
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        grid[r][c] = Math.abs(seed) % 10 < 5;
      }
    }
    return grid;
  }, [payload]);

  return (
    <svg
      viewBox="0 0 25 25"
      className={className}
      shapeRendering="crispEdges"
      aria-label="Mã VietQR chuyển khoản KTX"
    >
      <rect width="25" height="25" fill="#ffffff" />
      {cells.map((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect
              key={`${r}-${c}`}
              x={c}
              y={r}
              width={1}
              height={1}
              fill="#0A2259"
            />
          ) : null
        )
      )}
    </svg>
  );
};
