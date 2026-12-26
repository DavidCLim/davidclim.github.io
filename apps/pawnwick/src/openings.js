// Opening names, by the moves that lead to them.

const LIST = `
King's Pawn Opening|e4
Queen's Pawn Opening|d4
English Opening|c4
Reti Opening|Nf3
Bird's Opening|f4
King's Fianchetto|g3
Open Game|e4 e5
King's Knight Opening|e4 e5 Nf3
King's Gambit|e4 e5 f4
Vienna Game|e4 e5 Nc3
Bishop's Opening|e4 e5 Bc4
Center Game|e4 e5 d4
Philidor Defense|e4 e5 Nf3 d6
Petrov's Defense|e4 e5 Nf3 Nf6
Ruy Lopez|e4 e5 Nf3 Nc6 Bb5
Ruy Lopez: Morphy Defense|e4 e5 Nf3 Nc6 Bb5 a6
Italian Game|e4 e5 Nf3 Nc6 Bc4
Italian Game: Giuoco Piano|e4 e5 Nf3 Nc6 Bc4 Bc5
Two Knights Defense|e4 e5 Nf3 Nc6 Bc4 Nf6
Fried Liver Attack|e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7
Scotch Game|e4 e5 Nf3 Nc6 d4
Four Knights Game|e4 e5 Nf3 Nc6 Nc3 Nf6
Sicilian Defense|e4 c5
Sicilian Defense: Najdorf|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6
Sicilian Defense: Dragon|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6
French Defense|e4 e6
French Defense: Advance|e4 e6 d4 d5 e5
Caro-Kann Defense|e4 c6
Pirc Defense|e4 d6
Modern Defense|e4 g6
Alekhine's Defense|e4 Nf6
Scandinavian Defense|e4 d5
Queen's Gambit|d4 d5 c4
Queen's Gambit Accepted|d4 d5 c4 dxc4
Queen's Gambit Declined|d4 d5 c4 e6
Slav Defense|d4 d5 c4 c6
London System|d4 d5 Bf4
London System|d4 Nf6 Bf4
Indian Defense|d4 Nf6
King's Indian Defense|d4 Nf6 c4 g6
Nimzo-Indian Defense|d4 Nf6 c4 e6 Nc3 Bb4
Queen's Indian Defense|d4 Nf6 c4 e6 Nf3 b6
Grunfeld Defense|d4 Nf6 c4 g6 Nc3 d5
Benoni Defense|d4 Nf6 c4 c5
Dutch Defense|d4 f5
`.trim().split('\n').map((row) => row.split('|'));

const clean = (san) => san.replace(/[+#]$/, '');

// The most precise name for the moves played so far.
export function openingName(sans) {
  let best = '';
  let length = 0;
  const played = sans.map(clean);
  for (const [name, line] of LIST) {
    const moves = line.split(' ');
    if (moves.length > length && moves.every((m, i) => played[i] === m)) {
      best = name;
      length = moves.length;
    }
  }
  return best;
}

// How many of the first moves are still a known opening.
export function bookLength(sans) {
  const played = sans.map(clean);
  let length = 0;
  for (const [, line] of LIST) {
    const moves = line.split(' ');
    let same = 0;
    while (same < moves.length && played[same] === moves[same]) same++;
    length = Math.max(length, same);
  }
  return length;
}
