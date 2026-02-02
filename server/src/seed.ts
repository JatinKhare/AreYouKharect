import { QuestionService } from './services/questionService.js';
import { runMigrations } from './db/index.js';

runMigrations();

const sampleQuestions = [
  {
    category: 'Science',
    difficulty: 2,
    type: 'mcq' as const,
    promptText: 'What is the chemical symbol for gold?',
    hint1: 'It comes from the Latin word "aurum"',
    hint2: 'Two letters starting with A',
    correctAnswer: 'Au',
    options: [
      { label: 'A', text: 'Au', sortOrder: 0 },
      { label: 'B', text: 'Go', sortOrder: 1 },
      { label: 'C', text: 'Gd', sortOrder: 2 },
      { label: 'D', text: 'Ag', sortOrder: 3 },
    ],
  },
  {
    category: 'History',
    difficulty: 3,
    type: 'short' as const,
    promptText: 'In which year did World War II end?',
    hint1: 'Mid-1940s',
    hint2: 'The year ends with a 5',
    correctAnswer: '1945',
  },
  {
    category: 'Geography',
    difficulty: 2,
    type: 'mcq' as const,
    promptText: 'What is the capital of Australia?',
    hint1: 'Not Sydney or Melbourne',
    hint2: 'Starts with C',
    correctAnswer: 'Canberra',
    options: [
      { label: 'A', text: 'Sydney', sortOrder: 0 },
      { label: 'B', text: 'Melbourne', sortOrder: 1 },
      { label: 'C', text: 'Canberra', sortOrder: 2 },
      { label: 'D', text: 'Brisbane', sortOrder: 3 },
    ],
  },
  {
    category: 'Literature',
    difficulty: 4,
    type: 'short' as const,
    promptText: 'Who wrote "To Kill a Mockingbird"?',
    hint1: 'American author',
    hint2: 'First name is Harper',
    correctAnswer: 'Harper Lee',
  },
  {
    category: 'Science',
    difficulty: 3,
    type: 'mcq' as const,
    promptText: 'What is the speed of light in vacuum (approximately)?',
    hint1: 'Measured in km/s',
    hint2: 'Around 300,000',
    correctAnswer: '299,792 km/s',
    options: [
      { label: 'A', text: '299,792 km/s', sortOrder: 0 },
      { label: 'B', text: '150,000 km/s', sortOrder: 1 },
      { label: 'C', text: '500,000 km/s', sortOrder: 2 },
      { label: 'D', text: '100,000 km/s', sortOrder: 3 },
    ],
  },
];

console.log('Seeding database...');

sampleQuestions.forEach((q, index) => {
  QuestionService.create(q);
  console.log(`Created question ${index + 1}/${sampleQuestions.length}: ${q.promptText.substring(0, 50)}...`);
});

console.log('Seed completed!');
process.exit(0);
