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
};
