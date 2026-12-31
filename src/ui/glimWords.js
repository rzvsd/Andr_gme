// Every word Glim says (story/glim.js decides when). English only for launch. Chapters 1-2: he is a shy, tiny spark with
// few words (story plan, "How Glim grows"); later chapters give him more. Each line must still be true once the player
// knows he is Hush: he never says anything false, never hurts Gulp, never mocks a loss.

export const GLIM_NAME = "GLIM";

export const GLIM_LINES = Object.freeze({
  hello: "Hi. I'm Glim. I'll light the way.",
  back: "Missed me?",
  firstMap: "This way. I think.",
  next: (n) => `Level ${n}? Together.`,
  favourite: (hero) => `${hero} again? Good choice.`,
  win: Object.freeze(["You did it!", "Wow. Again!", "So bright!", "That was brave."]),
  loss: Object.freeze(["The dark is scary. You're not.", "Again? I'm right here.", "It's okay. Breathe."]),
  almost: "Almost. I saw it.", // only after a match that was nearly won: he never says anything false
  // In his Workshop (scenes/WorkshopScene.js): he turns Light into hearts and power. The second line only when he is touched
  // while sparks drift to him (story plan: "That is true").
  workshop: "Let's make you brighter.",
  keeps: "I keep a little. I'm hungry too.",
  // On the form screen (scenes/FormScene.js), and on Home when a hero can go Cosmic.
  ready: "Ready? I pass it on. You shine.",
  cosmic: "Look at you. Share it well.",
  cosmicWaits: (hero) => `${hero} is ready to go Cosmic!`,
  // The clue ladder of chapters 1 to 9 (story plan, "Clue ladder"): quiet moments a second play reads otherwise.
  clues: Object.freeze({
    2: Object.freeze({ mood: "happy", line: "Aim a little higher. That's it." }), // the last fight remembers this one (ui/storyWords.js HUSH_WORDS)
    5: Object.freeze({ mood: "happy", line: "The next shard is under the trees." }), // before anyone has found it: he has seen the lamp from inside
    10: Object.freeze({ mood: "dim", line: "That smile... Let's go." }), // Dark Gulp's blue grin: he knows it
    15: Object.freeze({ mood: "flat", line: "A voice? I... didn't hear it." }), // it was his voice; he did not hear it, he said it
    20: Object.freeze({ mood: "hum", line: "Hm hm hm hmm." }), // the four notes of Boo's lost dream: he dreamed it
    // Chapters 3 and 4.
    30: Object.freeze({ mood: "dim", line: "Can I stay behind you? Just a bit." }), // Maw tells of the spark that flew out: he was that spark
    // Chapters 5 and 6.
    50: Object.freeze({ mood: "dim", line: "I'm back. I didn't like that film." }), // he hid while PLAYER 7 REMOVED played: it is about him
    55: Object.freeze({ mood: "happy", line: "Darker here... and I feel bigger." }), // every light the garden loses goes home to him
    60: Object.freeze({ mood: "dim", line: "It wasn't the little ones' fault." }),
    // Chapters 7 and 8.
    65: Object.freeze({ mood: "flat", line: "I don't like closed doors." }), // he sat behind one
    70: Object.freeze({ mood: "dim", line: "He looked at me. Not at you." }), // Eclipse knows his family's face
    75: Object.freeze({ mood: "flat", line: "When I was inside... Look! A star!" }), // he said the truth and stopped
    80: Object.freeze({ mood: "happy", line: "We're almost home." }), // his home is the lighthouse
    // Chapter 9. After 90 he is gone: he went through the lamp door, and nobody says a word for him.
    85: Object.freeze({ mood: "happy", line: "They've waited so long." }), // Hush, who never had anyone to play with
    89: Object.freeze({ mood: "dim", line: "Whatever happens... good game." }),
    35: Object.freeze({ mood: "happy", line: "Thump, thump. Like a heart. Mine." }), // his glow beats with Ruby's shard: the same heartbeat
  }),
});
