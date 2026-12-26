// Sounds asked for by the story and the favours. The player's page puts the
// real thing here, so that their rules can also be tested without a browser.
let play: (id: string) => void = () => {};
export const setCue = (f: (id: string) => void) => { play = f; };
export const cue = (id: string) => play(id);
