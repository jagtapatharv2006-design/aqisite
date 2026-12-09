// Static CPCB-style guidance — general guidance, not live data or medical advice.

// Individual measures that reduce pollution at the source, not just personal exposure to it.
// Same AQI category for every reader, so unlike HEALTH_TIPS below this isn't indexed by category.
export const REDUCTION_TIPS: string[] = [
  "Use public transport, carpool, or cycle/walk for short trips instead of driving alone.",
  "Keep your vehicle serviced, and switch off the engine instead of idling at long signals.",
  "Don't burn garbage, leaves, or crop waste — compost it or use municipal collection.",
  "Use LPG or electric stoves instead of wood or coal for cooking and heating where you can.",
  "Skip firecrackers; choose quieter, smoke-free celebrations.",
  "Switch off lights and appliances when not in use — less demand on coal-based power plants.",
  "Plant trees and maintain green cover around your home.",
  "Follow local dust-control and odd-even rules during high-pollution spells.",
];

// Ported from design/prototype.html's HEALTH array, indexed the same as lib/aqi.ts CATEGORIES.
export const HEALTH_TIPS: { impact: string; tips: string[] }[] = [
  {
    impact: "Little or no impact on health.",
    tips: ["Outdoor plans are fine.", "Open windows to air out your rooms."],
  },
  {
    impact: "Very sensitive people may feel mild breathing discomfort.",
    tips: [
      "Most people can carry on as usual.",
      "If you are sensitive, watch for coughing or a tight chest.",
    ],
  },
  {
    impact:
      "People with asthma or other lung disease, heart disease, children and older adults may feel breathing discomfort.",
    tips: ["Keep long runs and hard workouts indoors if you have asthma.", "Carry your inhaler."],
  },
  {
    impact:
      "Most people may feel breathing discomfort on longer exposure. People with heart disease are affected more.",
    tips: [
      "Spend less time outdoors.",
      "Choose indoor exercise.",
      "A well-fitted N95 mask helps outside.",
    ],
  },
  {
    impact:
      "Longer exposure can cause respiratory illness. People with lung or heart disease are affected more.",
    tips: [
      "Stay indoors when you can.",
      "Skip outdoor exercise.",
      "Keep windows closed and use an air purifier if you have one.",
    ],
  },
  {
    impact: "Healthy people are affected too, and people with existing disease are seriously affected.",
    tips: [
      "Stay indoors and keep activity light.",
      "Wear an N95 mask if you must go out.",
      "Speak to a doctor if you have breathing trouble.",
    ],
  },
];
