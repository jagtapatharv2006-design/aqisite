// Static CPCB-style guidance per AQI category — general guidance, not live data or medical advice.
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
