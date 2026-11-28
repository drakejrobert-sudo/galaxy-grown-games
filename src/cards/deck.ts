export const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;
export const suits = ['♠', '♥', '♣', '♦'] as const;
const deckSize = ranks.length * suits.length;

export function cardRank(card: number) {
  return ranks[card % ranks.length];
}

export function cardSuit(card: number) {
  return suits[Math.floor(card / ranks.length)];
}

export function shuffleDeck(random = Math.random): number[] {
  const deck = Array.from({ length: deckSize }, (_, card) => card);
  for (let index = deck.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [deck[index], deck[swap]] = [deck[swap], deck[index]];
  }
  return deck;
}
