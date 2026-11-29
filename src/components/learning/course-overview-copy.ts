import { BookOpen, Compass, Dumbbell, Flag } from "lucide-react";
import type { LearningModuleView } from "@/lib/learning/types";
import { isMasterclassTrack, isWorkshopTrack } from "@/lib/learning/types";

export function prerequisitesFor(module: LearningModuleView, sql: boolean): string[] {
  if (sql) {
    return [
      "একটি কম্পিউটার—মোবাইল ব্রাউজারেও চলবে",
      "আগে SQL জানার দরকার নেই; শূন্য থেকে শুরু",
      "টেবিল/কলামের ইংরেজি নাম আর সাধারণ গণিত",
      "প্রতিদিন ৩০–৪৫ মিনিট অনুশীলনের সময়",
    ];
  }
  if (module.track === "design") {
    return [
      "একটি কম্পিউটার ও ব্রাউজার—আলাদা ডিজাইন টুল লাগবে না",
      "বেসিক প্রোগ্রামিং, HTTP আর SQL-এর সাধারণ ধারণা",
      "প্রতিদিন ৪৫–৬০ মিনিট পড়া ও সাদা কাগজে ডিজাইন আঁকার সময়",
      "একটা ক্যালকুলেটর বা নোটপ্যাড—napkin math-এর জন্য",
    ];
  }
  if (module.track === "tools") {
    return [
      "কম্পিউটার ও টার্মিনাল ব্যবহারের সাধারণ অভ্যাস",
      "প্রতিদিন ৩০–৪৫ মিনিট অনুশীলনের সময়",
      "আগের ট্র্যাক না থাকলেও চলবে",
    ];
  }
  return [
    module.order === 1
      ? "কোনো পূর্বশর্ত নেই—শূন্য থেকে শুরু"
      : "আগের ট্র্যাকের মূল ধারণা (রিভিশন নোট আছে)",
    "প্রতিদিন ৩০–৪৫ মিনিট অনুশীলনের সময়",
  ];
}

export function brief(module: LearningModuleView): string {
  const text = (module.description || module.goal).trim();
  // The header already prints the full brief; keep the overview to one line.
  return text.split(/(?<=[।.!?])\s/)[0] ?? text;
}

export function learningSteps(module: LearningModuleView, sql: boolean) {
  const checkpoint = module.checkpoint;
  const workshop = isWorkshopTrack(module.track);
  const masterclass = isMasterclassTrack(module.track);
  if (masterclass) {
    return [
      {
        icon: BookOpen,
        title: "গল্প ও ধারণা",
        detail: "প্রথমে প্রোডাকশনের ঘটনা, তারপর মডেল আর ট্রেড-অফ।",
      },
      {
        icon: Compass,
        title: "ভিজ্যুয়াল ও কোড",
        detail: "অ্যানিমেটেড আর্কিটেকচার, উদাহরণ আর রানেবল snippet।",
      },
      {
        icon: Dumbbell,
        title: "ডিজাইন প্র্যাকটিস",
        detail: "প্রতিটি টপিকে খোলা ডিজাইন exercise আর rubric; সাথে ছোট ল্যাব।",
      },
      {
        icon: Flag,
        title: "চেকপয়েন্ট",
        detail: checkpoint
          ? `${checkpoint.durationMinutes} মিনিটে ${checkpoint.problemCount}টি capstone সমস্যা; সব সলভ করলে ব্যাজ।`
          : "চেকপয়েন্ট শীঘ্রই আসবে।",
      },
    ];
  }
  return [
    {
      icon: BookOpen,
      title: sql ? "কনসেপ্ট, প্রশ্ন দিয়ে" : masterclass ? "গল্প, তারপর ধারণা" : "ধারণা",
      detail: sql
        ? "প্রথমে বাস্তব প্রশ্ন, তারপর সেই প্রশ্নের query ব্যাখ্যা।"
        : masterclass
          ? "প্রথমে প্রোডাকশনের ঘটনা, তারপর সিদ্ধান্ত আর ট্রেড-অফ।"
          : "কেন দরকার আর কীভাবে কাজ করে—উদাহরণসহ পড়ো।",
    },
    {
      icon: Compass,
      title: "গাইডেড",
      detail: "সমাধান দেখে দেখে ২টি সমস্যা হাতে-কলমে করো।",
    },
    {
      icon: Dumbbell,
      title: masterclass ? "ডিজাইন ড্রিল" : "প্র্যাকটিস",
      detail: workshop
        ? masterclass
          ? "নিজে একটা ডিজাইন সিদ্ধান্ত নাও, তারপর যুক্তি দিয়ে ডিফেন্ড করো।"
          : "একই ওয়ার্কফ্লো নিজে একবার দোহরাও।"
        : "নিজে চেষ্টা করো—সহজ থেকে কঠিন ক্রমে।",
    },
    {
      icon: Flag,
      title: "চেকপয়েন্ট",
      detail: checkpoint
        ? `${checkpoint.durationMinutes} মিনিটে ${checkpoint.problemCount}টি সমস্যা; সব সলভ করলে ব্যাজ।`
        : "মডিউল লঞ্চের সাথে টাইমড চেকপয়েন্ট আসবে।",
    },
  ];
}
