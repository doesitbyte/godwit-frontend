export type MealItem = {
  id: string
  name: string
  quantity: string
  calories: number
  protein: number
  fat: number
  carbs: number
}

export type Meal = {
  id: string
  title: string | null
  items: MealItem[]
}

export type LogEntry = {
  id: string
  rawInput: string
  date: string
  createdAt: string
  meals: Meal[]
}

export type Summary = {
  date: string
  totals: { calories: number; protein: number; fat: number; carbs: number }
  targets: {
    calories: number | null
    protein: number | null
    fat: number | null
    carbs: number | null
  }
}

export type Targets = {
  calorieTarget: number | null
  proteinTarget: number | null
  fatTarget: number | null
  carbsTarget: number | null
}

export type Gender = 'male' | 'female'
export type ActivityLevel =
  | 'sedentary'
  | 'lightly_active'
  | 'moderately_active'
  | 'very_active'
  | 'extra_active'
export type Goal = 'fat_loss' | 'maintain' | 'build_muscle'

export type RecommendedTargets = {
  calorieTarget: number
  proteinTarget: number
  fatTarget: number
  carbsTarget: number
}

export type Profile = {
  userId: string
  heightCm: number
  weightKg: number
  age: number
  gender: Gender
  activityLevel: ActivityLevel
  goal: Goal
  recommendedTargets: RecommendedTargets
  createdAt: string
  updatedAt: string
}
