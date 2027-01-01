// The variants: what the Variants tab says about each, and the short name its games go by.

export const VARIANTS = {
  duck: {
    name: 'Duck Chess', title: 'Duck Chess', tag: 'Duck', card: 'A rubber duck joins the game',
    about: "Chess with one rubber duck that gets in everyone's way.",
    rules: [
      ['Each turn', 'ol', ['<b>Move a piece</b> as usual.', '<b>Move the duck</b> to a different empty square.']],
      ['The duck', 'ul', ['Nothing can land on it or pass through it.', 'Knights can jump over it.', 'Both players move the same duck.', "It comes onto the board after White's first move."]],
      ['Winning', 'ul', ['There is no check. <b>Take the king</b> to win.', 'Kings may move into attacked squares and castle through them, but not through the duck.', 'If you have no move at all, <b>you win</b>.']],
    ],
  },
  hill: {
    name: 'King of the Hill', title: 'King of the Hill', tag: 'Hill', card: 'Race your king to the middle',
    about: 'Normal chess with a second way to win.',
    rules: [
      ['How to win', 'ul', ['Get your king to one of the four <b>middle squares</b>, tinted gold on the board.', 'Or <b>checkmate</b> the other king, as usual.']],
      ['Everything else', 'ul', ["Pieces move as in normal chess, and check still applies, so your king can't walk into danger.", 'Running short of pieces is not a draw: a lone king can still reach the hill.']],
    ],
  },
  snail: {
    name: 'Immortal Snail Chess', title: 'Snail Chess', tag: 'Snail', card: 'A snail is coming for your king',
    about: 'Each king has a snail that never stops following it.',
    rules: [
      ['The snails', 'ul', ['The <b>white snail</b> starts on a5 and follows the white king. The <b>black snail</b> starts on a4 and follows the black king.', 'After <b>every third move</b> you make, your snail crawls one square closer to your king.', 'The number on a snail is how many of your moves are left before it crawls.']],
      ['A wall', 'ul', ['A snail can never be taken.', 'Nothing can move onto it or through it. Only <b>knights</b> can jump past.', 'Anything in its way is <b>destroyed</b>, whichever side it is on.']],
      ['Winning', 'ul', ['If a snail touches a king, that king <b>dies instantly</b> and the game is over.', 'Checkmate still wins too.']],
    ],
  },
  raccoon: {
    name: 'Raccoon Chess', title: 'Raccoon Chess', tag: 'Raccoon', card: 'Catch it, get a piece back',
    about: 'A raccoon has been going through the taken pieces.',
    rules: [
      ['Turning up', 'ul', ['There is no raccoon at the start.', 'After the first take it appears on the empty <b>middle square</b> nearest to where that happened.']],
      ['In the way', 'ul', ['Nothing can move through it. Only <b>knights</b> can jump past.', 'It never sits down where it would block a check.']],
      ['Catching it', 'ul', ['<b>Take it</b> as you would a piece (a pawn takes it diagonally). That is your turn, and it only works if you have lost something.', 'Your <b>best lost piece comes back</b> to where it started, or the nearest free square in that row. A promoted piece comes back as a pawn.', 'The raccoon runs off, and turns up again after the next take.']],
      ['Winning', 'ul', ['Checkmate, as usual. The one who has just lost a piece gets the first go at the raccoon.']],
    ],
  },
  potato: {
    name: 'Hot Potato', title: 'Hot Potato', tag: 'Potato', card: 'Pass it on before it blows',
    about: 'Somebody is going to be left holding it.',
    rules: [
      ['Lighting it', 'ul', ['There is no potato at the start.', 'The first piece to take something <b>picks it up</b>. After it goes off, the next take lights a new one.']],
      ['Passing it', 'ul', ['Move the potato piece <b>next to an enemy piece</b> and it jumps across. Beside more than one, the most valuable gets it.', 'Take the potato piece and yours is holding it.', 'Kings never hold it. A king that takes the potato piece puts it out.']],
      ['Boom', 'ul', ['It counts down 8 moves, 4 each. Passing it does not reset it.', 'At 0 the holder and <b>everything next to it</b> are destroyed, yours and theirs.']],
      ['Winning', 'ul', ['Catch their king in the blast, or checkmate. A blast can get your own king too.']],
    ],
  },
  fuse: {
    name: 'Fuse Chess', title: 'Fuse Chess', tag: 'Fuse', card: 'Two pieces become one',
    about: 'Put two of your pieces together to make one that moves like both.',
    rules: [
      ['Fusing', 'ul', ['Move a piece <b>onto another of your own</b> and they fuse. That is your turn.', 'Tap where you want it and then confirm, or drag one onto the other.', 'Any two pieces <b>but the king</b>. A fused piece cannot fuse again.', 'It has to add something, so two knights, or a queen and a rook, cannot fuse.']],
      ['The fused piece', 'ul', ['It moves and takes like <b>either half</b>.', 'The smaller piece <b>wears the bigger one\'s top</b>: a crown, a mitre, battlements or horse ears.', 'A bishop and a rook make an ordinary queen.', 'A pawn half steps one square forward or takes diagonally. It <b>never promotes</b>.']],
      ['Winning', 'ul', ['Checkmate, as usual.', 'Take a fused piece and <b>both halves are gone</b>.']],
    ],
  },
  jester: {
    name: 'Jester Chess', title: 'Jester Chess', tag: 'Jester', card: 'It copies the other side',
    about: 'Each side gets a jester that moves like whatever the other side last moved.',
    rules: [
      ['Joining', 'ul', ['The jesters are not on the board at first.', 'When you first move a knight or bishop from home, <b>your jester pops up</b> on the square it left.']],
      ['Moving', 'ul', ['Your jester moves like <b>the piece your opponent just moved</b>. The small picture on it shows which.', 'Copying a pawn, it steps one square forward or takes one square diagonally. It never promotes.', 'If they move their jester, yours becomes whatever theirs was: a jester that moved like a knight makes yours a knight.']],
      ['Kings', 'ul', ["You can't make a move that would let their jester copy it and reach your king.", "A jester can't check you just by standing there, but it can help with checkmate.", 'A jester can be taken like any other piece.']],
    ],
  },
};

// Fuse Chess is off. Set this to true to bring it back.
export const FUSE_CHESS_ON = false;
if (!FUSE_CHESS_ON) delete VARIANTS.fuse;

// King of the Hill is off for now. Set this to true to bring it back.
export const HILL_ON = false;
if (!HILL_ON) delete VARIANTS.hill;

// Hot Potato is off too, with Raccoon Chess in its place. Set this to true to bring it back.
export const POTATO_ON = false;
if (!POTATO_ON) delete VARIANTS.potato;
