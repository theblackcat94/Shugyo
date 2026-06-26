import { Utensils } from "lucide-react";
import { KaizenWorkshop } from "@/components/journey-visuals";
import { MealLogForm } from "@/components/meal-log-form";
import { PageFrame, Panel } from "@/components/page-frame";
import { getCurrentUser } from "@/lib/current-user";
import { computeJourneyState, practiceCountInDays } from "@/lib/metrics";
import { assessRecovery } from "@/lib/metrics/recovery";
import { meals } from "@/lib/mock-data";

export default async function FoodPage() {
  const user = await getCurrentUser();
  const displayMeals = user
    ? user.meals.map((meal) => ({
        name: meal.name,
        protein: meal.proteinG,
        carbs: meal.carbsG,
        fat: meal.fatG,
      }))
    : meals;

  const journeyState = user
    ? computeJourneyState({
        practiceCount7d: practiceCountInDays(user.activities),
        refinementCount: user.dailyPractices?.length ?? 0,
        misogiReadiness: user.misogi?.readiness ?? 30,
        misogiProgress: user.misogi?.progress ?? 10,
        terrain: assessRecovery({
          sleepRecords: user.sleepRecords,
          practiceCount7d: practiceCountInDays(user.activities),
        }).terrain,
      })
    : null;

  return (
    <PageFrame
      eyebrow="Nourishment"
      title="Food supports the practice."
      description="Meals can be entered precisely or estimated with help, but the purpose is recovery, steadiness, and refinement rather than chasing numbers."
    >
      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <KaizenWorkshop state={journeyState?.kaizen}>
          <p className="text-sm leading-6 text-stone-400">
            Nutrition becomes a craft: enough structure to learn, enough flexibility to keep returning.
          </p>
          {user ? <div className="mt-4"><MealLogForm /></div> : null}
        </KaizenWorkshop>

        <Panel title="Recent nourishment" eyebrow="Practice support">
          <div className="grid gap-4 lg:grid-cols-3">
            {displayMeals.length ? displayMeals.map((meal) => (
              <div className="rounded-md border border-stone-800 bg-stone-950 p-4" key={meal.name}>
                <Utensils className="mb-4 text-stone-300" size={18} />
                <p className="font-semibold text-stone-100">{meal.name}</p>
                <p className="mt-4 text-sm leading-6 text-stone-400">
                  Protein {meal.protein}g / Carbs {meal.carbs}g / Fat {meal.fat}g
                </p>
                <p className="mt-3 text-xs uppercase tracking-[0.16em] text-stone-600">
                  Supports recovery
                </p>
              </div>
            )) : (
              <div className="rounded-md border border-stone-800 bg-stone-950 p-4 text-sm leading-6 text-stone-500 lg:col-span-3">
                No meals logged yet. Nourishment signals will appear here once you add them.
              </div>
            )}
          </div>
        </Panel>
      </div>
    </PageFrame>
  );
}
