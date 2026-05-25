import { authClient, getToken } from '@/lib/auth-client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, useEffect } from 'react'

import { AppLayout } from '@/components/app-nav'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { apiFetch } from '@/lib/api'
import { requireAuth } from '@/lib/require-auth'
import type { ActivityLevel, Gender, Goal, Profile, Targets } from '@/lib/types'

export const Route = createFileRoute('/settings')({
  beforeLoad: () => requireAuth(),
  component: Settings,
})

const targetFields = [
  { key: 'calorieTarget', label: 'Calories', unit: 'kcal' },
  { key: 'proteinTarget', label: 'Protein', unit: 'g' },
  { key: 'carbsTarget', label: 'Carbs', unit: 'g' },
  { key: 'fatTarget', label: 'Fat', unit: 'g' },
] as const

const activityOptions: { value: ActivityLevel; label: string; description: string }[] = [
  { value: 'sedentary', label: 'Sedentary', description: 'Desk job, no exercise' },
  { value: 'lightly_active', label: 'Lightly active', description: '1–3 days/week' },
  { value: 'moderately_active', label: 'Moderately active', description: '3–5 days/week' },
  { value: 'very_active', label: 'Very active', description: '6–7 days/week' },
  { value: 'extra_active', label: 'Extra active', description: 'Physical job + daily training' },
]

const goalOptions: { value: Goal; label: string }[] = [
  { value: 'fat_loss', label: 'Fat loss' },
  { value: 'maintain', label: 'Maintain' },
  { value: 'build_muscle', label: 'Build muscle' },
]

const inputClass =
  'w-28 rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-right text-foreground focus:outline-none focus:ring-2 focus:ring-ring tabular-nums'

function Settings() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const token = getToken()
      return apiFetch<Profile | null>(token!, '/profile')
    },
  })

  const { data: targets, isLoading: targetsLoading } = useQuery({
    queryKey: ['targets'],
    queryFn: async () => {
      const token = getToken()
      return apiFetch<Targets | null>(token!, '/targets')
    },
  })

  const [profileForm, setProfileForm] = useState({
    heightCm: '',
    weightKg: '',
    age: '',
    gender: 'male' as Gender,
    activityLevel: 'moderately_active' as ActivityLevel,
    goal: 'maintain' as Goal,
  })

  const [targetForm, setTargetForm] = useState({
    calorieTarget: '',
    proteinTarget: '',
    fatTarget: '',
    carbsTarget: '',
  })

  useEffect(() => {
    if (profile) {
      setProfileForm({
        heightCm: profile.heightCm.toString(),
        weightKg: profile.weightKg.toString(),
        age: profile.age.toString(),
        gender: profile.gender,
        activityLevel: profile.activityLevel,
        goal: profile.goal,
      })
    }
  }, [profile])

  useEffect(() => {
    if (targets) {
      setTargetForm({
        calorieTarget: targets.calorieTarget?.toString() ?? '',
        proteinTarget: targets.proteinTarget?.toString() ?? '',
        fatTarget: targets.fatTarget?.toString() ?? '',
        carbsTarget: targets.carbsTarget?.toString() ?? '',
      })
    }
  }, [targets])

  const {
    mutate: saveProfile,
    isPending: profilePending,
    error: profileError,
    isSuccess: profileSuccess,
  } = useMutation({
    mutationFn: async () => {
      const token = getToken()
      return apiFetch<Profile>(token!, '/profile', {
        method: 'PUT',
        body: JSON.stringify({
          heightCm: Number(profileForm.heightCm),
          weightKg: Number(profileForm.weightKg),
          age: Number(profileForm.age),
          gender: profileForm.gender,
          activityLevel: profileForm.activityLevel,
          goal: profileForm.goal,
        }),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] })
    },
  })

  const {
    mutate: saveTargets,
    isPending: targetsPending,
    error: targetsError,
    isSuccess: targetsSuccess,
  } = useMutation({
    mutationFn: async () => {
      const token = getToken()
      return apiFetch(token,'/targets', {
        method: 'PUT',
        body: JSON.stringify({
          calorieTarget: targetForm.calorieTarget ? Number(targetForm.calorieTarget) : null,
          proteinTarget: targetForm.proteinTarget ? Number(targetForm.proteinTarget) : null,
          fatTarget: targetForm.fatTarget ? Number(targetForm.fatTarget) : null,
          carbsTarget: targetForm.carbsTarget ? Number(targetForm.carbsTarget) : null,
        }),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['targets'] })
      queryClient.invalidateQueries({ queryKey: ['summary'] })
    },
  })

  const profileFormValid =
    profileForm.heightCm !== '' && profileForm.weightKg !== '' && profileForm.age !== ''

  function applyRecommended() {
    if (!profile) return
    const r = profile.recommendedTargets
    setTargetForm({
      calorieTarget: r.calorieTarget.toString(),
      proteinTarget: r.proteinTarget.toString(),
      fatTarget: r.fatTarget.toString(),
      carbsTarget: r.carbsTarget.toString(),
    })
  }

  const isLoading = profileLoading || targetsLoading

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-6 md:px-8 pt-6 pb-28 space-y-6">
        <h1 className="text-2xl font-semibold">Settings</h1>

        {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}

        {!isLoading && (
          <>
            {/* Profile section */}
            <div className="space-y-3">
              <div>
                <h2 className="text-base font-semibold">Profile</h2>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Used to calculate recommended macro targets
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden">
                <div className="flex items-center justify-between gap-4 px-5 py-3">
                  <div>
                    <p className="text-sm font-medium">Height</p>
                    <p className="text-xs text-muted-foreground">cm</p>
                  </div>
                  <input
                    type="number"
                    min="100"
                    max="250"
                    placeholder="—"
                    value={profileForm.heightCm}
                    onChange={(e) => setProfileForm((f) => ({ ...f, heightCm: e.target.value }))}
                    className={inputClass}
                  />
                </div>

                <div className="flex items-center justify-between gap-4 px-5 py-3">
                  <div>
                    <p className="text-sm font-medium">Weight</p>
                    <p className="text-xs text-muted-foreground">kg</p>
                  </div>
                  <input
                    type="number"
                    min="30"
                    step="0.1"
                    placeholder="—"
                    value={profileForm.weightKg}
                    onChange={(e) => setProfileForm((f) => ({ ...f, weightKg: e.target.value }))}
                    className={inputClass}
                  />
                </div>

                <div className="flex items-center justify-between gap-4 px-5 py-3">
                  <div>
                    <p className="text-sm font-medium">Age</p>
                    <p className="text-xs text-muted-foreground">years</p>
                  </div>
                  <input
                    type="number"
                    min="10"
                    max="120"
                    placeholder="—"
                    value={profileForm.age}
                    onChange={(e) => setProfileForm((f) => ({ ...f, age: e.target.value }))}
                    className={inputClass}
                  />
                </div>

                <div className="flex items-center justify-between gap-4 px-5 py-3">
                  <p className="text-sm font-medium">Gender</p>
                  <Select
                    value={profileForm.gender}
                    onValueChange={(v) => setProfileForm((f) => ({ ...f, gender: v as Gender }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between gap-4 px-5 py-3">
                  <div>
                    <p className="text-sm font-medium">Activity level</p>
                    <p className="text-xs text-muted-foreground">
                      {activityOptions.find((o) => o.value === profileForm.activityLevel)?.description}
                    </p>
                  </div>
                  <Select
                    value={profileForm.activityLevel}
                    onValueChange={(v) =>
                      setProfileForm((f) => ({ ...f, activityLevel: v as ActivityLevel }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {activityOptions.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between gap-4 px-5 py-3">
                  <p className="text-sm font-medium">Goal</p>
                  <Select
                    value={profileForm.goal}
                    onValueChange={(v) => setProfileForm((f) => ({ ...f, goal: v as Goal }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {goalOptions.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {profileError && (
                <p className="text-sm text-destructive">{profileError.message}</p>
              )}
              {profileSuccess && <p className="text-sm text-chart-1">Saved.</p>}

              <Button
                onClick={() => saveProfile()}
                disabled={profilePending || !profileFormValid}
                className="w-full sm:w-auto"
              >
                {profilePending ? 'Saving…' : 'Save profile'}
              </Button>
            </div>

            {/* Recommended targets card */}
            {profile && (
              <div className="rounded-xl border border-border bg-card p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold">Recommended targets</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Based on your profile</p>
                </div>
                <div className="grid grid-cols-4 gap-3">
                  {[
                    {
                      label: 'Calories',
                      value: profile.recommendedTargets.calorieTarget,
                      unit: 'kcal',
                    },
                    {
                      label: 'Protein',
                      value: profile.recommendedTargets.proteinTarget,
                      unit: 'g',
                    },
                    {
                      label: 'Carbs',
                      value: profile.recommendedTargets.carbsTarget,
                      unit: 'g',
                    },
                    { label: 'Fat', value: profile.recommendedTargets.fatTarget, unit: 'g' },
                  ].map(({ label, value, unit }) => (
                    <div key={label} className="space-y-0.5">
                      <p className="text-xs text-muted-foreground">{label}</p>
                      <p className="text-lg font-semibold tabular-nums">{value}</p>
                      <p className="text-xs text-muted-foreground">{unit}</p>
                    </div>
                  ))}
                </div>
                <Button variant="outline" onClick={applyRecommended} className="w-full sm:w-auto">
                  Apply to targets
                </Button>
              </div>
            )}

            {/* Targets section */}
            <div className="space-y-3">
              <div>
                <h2 className="text-base font-semibold">Daily targets</h2>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Set manually or apply from your profile above
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden">
                {targetFields.map(({ key, label, unit }) => (
                  <div key={key} className="flex items-center justify-between gap-4 px-5 py-3">
                    <div>
                      <p className="text-sm font-medium">{label}</p>
                      <p className="text-xs text-muted-foreground">{unit}</p>
                    </div>
                    <input
                      type="number"
                      min="0"
                      placeholder="—"
                      value={targetForm[key]}
                      onChange={(e) =>
                        setTargetForm((f) => ({ ...f, [key]: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </div>
                ))}
              </div>

              {targetsError && (
                <p className="text-sm text-destructive">{targetsError.message}</p>
              )}
              {targetsSuccess && <p className="text-sm text-chart-1">Saved.</p>}

              <Button
                onClick={() => saveTargets()}
                disabled={targetsPending}
                className="w-full sm:w-auto"
              >
                {targetsPending ? 'Saving…' : 'Save targets'}
              </Button>
            </div>

            <div className="pt-2">
              <Button
                variant="outline"
                onClick={async () => {
                  await authClient.signOut()
                  localStorage.removeItem('bearer_token')
                  navigate({ to: '/sign-in' })
                }}
                className="w-full sm:w-auto text-destructive border-destructive/40 hover:bg-destructive/10"
              >
                Sign out
              </Button>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  )
}
