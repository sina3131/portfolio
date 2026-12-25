/** A pointing hand. "." is a mark of the hand. "#" is ground around it, so that it stands out from what is behind. */
const rows = [
  "     ##         ",
  "    #..#        ",
  "    #..#        ",
  "    #..#        ",
  "    #..###      ",
  "    #..#..###   ",
  "    #..#..#..## ",
  " ## #..#..#..#.#",
  "#..##..#..#..#.#",
  "#...#..........#",
  " #..#..........#",
  "  #.#..........#",
  "  #............#",
  "   #..........# ",
  "   #..........# ",
  "    #........#  ",
  "    ##########  ",
];

/** The hand that shows how the space works. It is made of marks, like everything in the space. */
export function GuideHand({ ref }: { ref: React.Ref<HTMLDivElement> }) {
  const marks = rows.flatMap((row, y) => [...row].map((kind, x) => ({ kind, x, y })));
  return (
    <div ref={ref} aria-hidden className="space-hand">
      <svg viewBox="0 0 16 17" width="60" height="64">
        {marks.map(
          ({ kind, x, y }) => kind !== " " && <rect key={`${x} ${y}`} x={x - 0.1} y={y - 0.1} width="1.2" height="1.2" className="fill-ground" />,
        )}
        {marks.map(
          ({ kind, x, y }) => kind === "." && <rect key={`${x} ${y}`} x={x + 0.05} y={y + 0.05} width="0.9" height="0.9" className="fill-ink" />,
        )}
      </svg>
    </div>
  );
}
