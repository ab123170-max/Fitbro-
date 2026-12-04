export type FitnessGoal =
  | 'LOSE_FAT'
  | 'BUILD_MUSCLE'
  | 'STRENGTH'
  | 'CALISTHENICS'
  | 'ENDURANCE'
  | 'FLEXIBILITY';

export type ExperienceLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export type WorkoutCategory = 'CALISTHENICS' | 'STRENGTH' | 'CARDIO' | 'FLEXIBILITY';

export type DifficultyLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export type MuscleGroup =
  | 'CHEST'
  | 'BACK'
  | 'SHOULDERS'
  | 'BICEPS'
  | 'TRICEPS'
  | 'LEGS'
  | 'CORE'
  | 'FULL_BODY'
  | 'CARDIO_SYSTEM'
  | 'MOBILITY';

export type EquipmentType =
  | 'NONE'
  | 'PULL_UP_BAR'
  | 'DIP_BARS'
  | 'DUMBBELLS'
  | 'RESISTANCE_BAND'
  | 'JUMP_ROPE'
  | 'BIKE'
  | 'MAT';

export type ProgressionTrackKey = 'CHIN_UP' | 'PUSH_UP' | 'PLANK';

export interface UserProfile {
  name: string;
  age: number;
  gender?: string;
  heightCm: number;
  weightKg: number;
  experienceLevel: ExperienceLevel;
  primaryGoal: FitnessGoal;
  availableEquipment: EquipmentType[];
  workoutDays: number[];
  dailyMinutes: number;
  updatedAt: number;
}

export interface Exercise {
  id: string;
  name: string;
  category: WorkoutCategory;
  primaryMuscleGroup: MuscleGroup;
  difficulty: DifficultyLevel;
  equipment: EquipmentType;
  instructions: string;
  defaultSets: number;
  defaultRepsOrSeconds: string;
  isTimeBased: boolean;
  targetSeconds: number;
  restSeconds: number;
  commonMistakes: string;
  safetyPrecautions: string;
  imageUrl: string;
  estimatedMet: number;
}

export interface WorkoutPlanDay {
  id: string;
  dayOfWeek: number;
  title: string;
  category: WorkoutCategory;
  muscleGroups: MuscleGroup[];
  difficulty: DifficultyLevel;
  durationMinutes: number;
  isRecoveryDay: boolean;
  exerciseIds: string[];
  isCustom?: boolean;
}

export interface WorkoutSession {
  id: string;
  planTitle: string;
  category: WorkoutCategory;
  startedAt: number;
  completedAt: number;
  durationMinutes: number;
  completedSets: number;
  targetSets: number;
  caloriesBurnedEstimate: number;
  exercisesCompleted: string[];
  averageRpe: number;
  painReported: boolean;
}

export interface ExerciseSetLog {
  id: string;
  sessionId: string;
  exerciseId: string;
  exerciseName: string;
  setNumber: number;
  targetRepsOrSeconds: string;
  completedValue: number;
  isTimeBased: boolean;
  cleanForm: boolean;
  loggedAt: number;
}

export interface BodyMeasurement {
  id: string;
  recordedAt: number;
  weightKg: number;
  heightCm: number;
  waistCm?: number;
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
  photoDataUrl?: string;
}

export interface WeightHistoryEntry {
  id: string;
  weightKg: number;
  recordedAt: number;
  note?: string;
}

export interface CalisthenicsProgress {
  trackKey: ProgressionTrackKey;
  currentStageIndex: number;
  lastValue: number;
  cleanFormConfirmed: boolean;
  consecutiveCleanSessions: number;
  updatedAt: number;
}

export interface ProgressionRecordEntry {
  id: string;
  stageIndex: number;
  stageName: string;
  achievedValue: number;
  cleanForm: boolean;
  painReported: boolean;
  recordedAt: number;
}

export interface PlankRecord {
  id: string;
  stageIndex: number;
  stageName: string;
  holdSeconds: number;
  cleanForm: boolean;
  recordedAt: number;
}

export interface CardioRecord {
  id: string;
  exerciseId: string;
  activityName: string;
  durationSeconds: number;
  distanceKm?: number;
  caloriesEstimate: number;
  recordedAt: number;
}

export interface FitnessMilestone {
  id: string;
  title: string;
  description: string;
  category: string;
  achieved: boolean;
  achievedAt?: number;
}

export interface ProgressPhotoMeta {
  id: string;
  internalPath: string;
  fileName: string;
  capturedAt: number;
  weightKgAtCapture?: number;
  previewDataUrl?: string;
}

export interface PersonalFitnessGoal {
  id: string;
  goalType: FitnessGoal;
  title: string;
  targetValue: number;
  currentValue: number;
  unit: string;
  isActive: boolean;
  createdAt: number;
  completedAt?: number;
}

export interface ProgressionStage {
  index: number;
  name: string;
  targetLabel: string;
  targetThreshold: number;
  isTimeBased: boolean;
  formCue: string;
}

export interface ProgressionEvaluation {
  updated: CalisthenicsProgress;
  decisionTitle: string;
  decisionReason: string;
  advanced: boolean;
  deloaded: boolean;
}

export interface ReminderPreference {
  key: string;
  title: string;
  message: string;
  timeHHMM: string;
  enabled: boolean;
}

export interface CoachMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  source?: 'gemini' | 'offline';
}

export type AppTab = 'home' | 'workouts' | 'progress' | 'coach' | 'profile';
