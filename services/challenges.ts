import type { AlarmChallenge, ChallengeType } from '@/types/alarm';

// Savage messages for wrong answers
export const SAVAGE_WRONG_MESSAGES = [
  "U don die! 💀 Try again abeg",
  "Omo you no sabi anything 😂 Try again!",
  "Wetin be this? 🤦‍♂️ Wrong answer!",
  "Na wa for you o! 😤 That's wrong!",
  "You dey sleep for brain? 🧠💤",
  "Chai! Wrong answer! Wake up joor! 😫",
  "This one na fail woefully 📉",
  "Your brain still dey sleep 😴",
  "Abeg try harder! This one no correct 🙅‍♂️",
  "E be like say you no ready 💀",
  "Oga/Madam try again na! 😅",
  "No be so! Think well 🤔",
  " omo shey i con dull"
];

// Savage messages for the challenge screen
export const SAVAGE_WAKE_MESSAGES = [
  "WAKE UP! ⚠️ No time for sleep!",
  "Oya stand up! 🔥 Time don reach!",
  "Your sleep don finish! 💀",
  "Rise up champion! 🏆 No dulling!",
  "Get up or regret am later! 😤",
  "Morning don break! ☀️ No forming!",
  "You wan miss opportunities? 🤑 Wake up!",
  "Omo better wake up o! ⏰",
  "Sleep na scam! 💯 Time to shine!",
  "E don do! Stand up jeje! 🚨",
];

// Success messages
export const SUCCESS_MESSAGES = [
  { emoji: "🎉", text: "You don conquer am!", subtext: "Correct! Now go and prosper!" },
  { emoji: "🔥", text: "Na boss you be!", subtext: "Brain don wake up!" },
  { emoji: "💪", text: "Champion!", subtext: "You too good abeg!" },
  { emoji: "🏆", text: "Winner!", subtext: "Today go be your day!" },
  { emoji: "⭐", text: "Superstar!", subtext: "You don show dem!" },
  { emoji: "🚀", text: "Na you biko!", subtext: "Go conquer today!" },
];

// Math challenge generation - MORE COMPLEX
function generateMathChallenge(difficulty: 'easy' | 'medium' | 'hard'): AlarmChallenge {
  let question: string, answer: number;

  switch (difficulty) {
    case 'easy':
      // Two number operations
      const num1e = Math.floor(Math.random() * 30) + 10;
      const num2e = Math.floor(Math.random() * 20) + 5;
      const ope = Math.random() > 0.5 ? '+' : '-';
      if (ope === '-' && num2e > num1e) {
        answer = num2e - num1e;
        question = `${num2e} ${ope} ${num1e} = ?`;
      } else {
        answer = ope === '+' ? num1e + num2e : num1e - num2e;
        question = `${num1e} ${ope} ${num2e} = ?`;
      }
      break;

    case 'medium':
      // Three number operations or multiplication
      const opType = Math.random();
      if (opType < 0.4) {
        // Multiplication
        const num1m = Math.floor(Math.random() * 12) + 3;
        const num2m = Math.floor(Math.random() * 12) + 3;
        answer = num1m * num2m;
        question = `${num1m} × ${num2m} = ?`;
      } else if (opType < 0.7) {
        // Three number addition/subtraction
        const a = Math.floor(Math.random() * 40) + 20;
        const b = Math.floor(Math.random() * 30) + 10;
        const c = Math.floor(Math.random() * 20) + 5;
        answer = a + b - c;
        question = `${a} + ${b} - ${c} = ?`;
      } else {
        // Division that works out evenly
        const divisor = Math.floor(Math.random() * 10) + 2;
        const quotient = Math.floor(Math.random() * 12) + 2;
        const dividend = divisor * quotient;
        answer = quotient;
        question = `${dividend} ÷ ${divisor} = ?`;
      }
      break;

    case 'hard':
      // Complex multi-step problems
      const hardType = Math.random();
      if (hardType < 0.25) {
        // (a × b) + c
        const a = Math.floor(Math.random() * 12) + 3;
        const b = Math.floor(Math.random() * 8) + 2;
        const c = Math.floor(Math.random() * 50) + 10;
        answer = (a * b) + c;
        question = `(${a} × ${b}) + ${c} = ?`;
      } else if (hardType < 0.5) {
        // a² + b
        const a = Math.floor(Math.random() * 10) + 3;
        const b = Math.floor(Math.random() * 30) + 10;
        answer = (a * a) + b;
        question = `${a}² + ${b} = ?`;
      } else if (hardType < 0.75) {
        // (a + b) × c
        const a = Math.floor(Math.random() * 15) + 5;
        const b = Math.floor(Math.random() * 15) + 5;
        const c = Math.floor(Math.random() * 6) + 2;
        answer = (a + b) * c;
        question = `(${a} + ${b}) × ${c} = ?`;
      } else {
        // Large multiplication
        const a = Math.floor(Math.random() * 20) + 11;
        const b = Math.floor(Math.random() * 9) + 3;
        answer = a * b;
        question = `${a} × ${b} = ?`;
      }
      break;

    default:
      answer = 0;
      question = '0 + 0 = ?';
  }

  return {
    type: 'math',
    difficulty,
    question,
    answer,
  };
}

// Memory sequence challenge - LONGER SEQUENCES
function generateMemoryChallenge(difficulty: 'easy' | 'medium' | 'hard'): AlarmChallenge {
  let length: number;
  
  switch (difficulty) {
    case 'easy':
      length = 5;
      break;
    case 'medium':
      length = 7;
      break;
    case 'hard':
      length = 10;
      break;
    default:
      length = 5;
  }

  const sequence = Array.from({ length }, () => Math.floor(Math.random() * 9) + 1);

  return {
    type: 'memory',
    difficulty,
    sequence,
    question: 'Remember this sequence:',
  };
}

// Typing challenge phrases - LONGER AND HARDER
const TYPING_PHRASES = {
  easy: [
    'Wake up and shine today',
    'No more sleep for you',
    'Time to start the day',
    'Good morning champion',
    'Rise up and conquer',
    'Your day awaits you now',
  ],
  medium: [
    'The early bird catches the worm every time',
    'Success comes to those who wake up early',
    'Every morning is a fresh opportunity',
    'Stop pressing snooze and start living',
    'Dreams dont work unless you wake up',
    'Today is going to be absolutely amazing',
    'You are stronger than your sleepy feelings',
  ],
  hard: [
    'The quick brown fox jumps over the lazy sleeping dog',
    'Success is not final and failure is not fatal keep going',
    'Every single morning brings new potential for greatness',
    'The only way to achieve great work is to love what you do',
    'Your future depends entirely on what you choose to do today',
    'Discipline is choosing between what you want now and what you want most',
    'Wake up with determination and go to bed with satisfaction everyday',
    'The difference between ordinary and extraordinary is that little extra effort',
  ],
};

function generateTypingChallenge(difficulty: 'easy' | 'medium' | 'hard'): AlarmChallenge {
  const phrases = TYPING_PHRASES[difficulty];
  const phrase = phrases[Math.floor(Math.random() * phrases.length)];

  return {
    type: 'typing',
    difficulty,
    question: phrase,
    answer: phrase.toLowerCase().replace(/[^a-z0-9\s]/g, ''),
  };
}

// Shake challenge - MORE SHAKES
function generateShakeChallenge(difficulty: 'easy' | 'medium' | 'hard'): AlarmChallenge {
  let shakeCount: number;
  
  switch (difficulty) {
    case 'easy':
      shakeCount = 20;
      break;
    case 'medium':
      shakeCount = 40;
      break;
    case 'hard':
      shakeCount = 75;
      break;
    default:
      shakeCount = 20;
  }

  return {
    type: 'shake',
    difficulty,
    question: `Shake your phone ${shakeCount} times!`,
    answer: shakeCount,
  };
}

// Main challenge generator
export function generateChallenge(
  type: ChallengeType,
  difficulty: 'easy' | 'medium' | 'hard'
): AlarmChallenge {
  switch (type) {
    case 'math':
      return generateMathChallenge(difficulty);
    case 'memory':
      return generateMemoryChallenge(difficulty);
    case 'typing':
      return generateTypingChallenge(difficulty);
    case 'shake':
      return generateShakeChallenge(difficulty);
    default:
      return generateMathChallenge(difficulty);
  }
}

// Verify challenge answer
export function verifyChallenge(challenge: AlarmChallenge, userAnswer: string | number | number[]): boolean {
  switch (challenge.type) {
    case 'math':
      return Number(userAnswer) === challenge.answer;
    
    case 'typing':
      const normalizedUser = String(userAnswer).toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
      const normalizedAnswer = String(challenge.answer).toLowerCase().trim();
      return normalizedUser === normalizedAnswer;
    
    case 'memory':
      if (!Array.isArray(userAnswer) || !challenge.sequence) return false;
      return userAnswer.length === challenge.sequence.length &&
        userAnswer.every((val, idx) => val === challenge.sequence![idx]);
    
    case 'shake':
      return Number(userAnswer) >= Number(challenge.answer);
    
    default:
      return false;
  }
}
