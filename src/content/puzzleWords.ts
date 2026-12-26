import type { Puzzle } from './place'

/** What the buttons for a puzzle say: before he has won it, and after. */
export function puzzleWords(puzzle: Puzzle): { first: string; again: string } {
  switch (puzzle.kind) {
    case 'dig':
      return { first: `Dig for ${puzzle.treasure.name}!`, again: 'Dig again' }
    case 'mirrors':
      return { first: 'Light up the ice!', again: 'Use the mirrors again' }
    case 'slingshot':
      return { first: 'Slingshot!', again: 'Slingshot again' }
    case 'rover':
      return { first: 'Drive the rover!', again: 'Drive again' }
    case 'balloon':
      return { first: 'Ride the wind!', again: 'Fly again' }
    case 'rings':
      return { first: 'Crash the ice!', again: 'Crash more ice' }
    case 'roll':
      return { first: 'Catch diamonds!', again: 'Catch more diamonds' }
    case 'tug':
      return { first: 'Be a detective!', again: 'Find more worlds' }
    case 'flyby':
      return { first: 'Fly past Pluto!', again: 'Fly past again' }
    case 'fold':
      return { first: 'Wake up the gate!', again: 'Fold more space' }
  }
}
