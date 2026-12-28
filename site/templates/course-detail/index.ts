import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { CourseDetail } from "./CourseDetail.ts";
import code from "./CourseDetail.ts?raw";

export const template: Template = {
  slug: "course-detail",
  name: "Content - Course Detail",
  description:
    "Long-form sales page for a course, in two columns: a poster, syllabus, instructor, reviews and questions beside a sticky enroll rail with the price, a self-paced or cohort start, and a weekly pace that sets a finish date.",
  code,
  render: (h) => ToastViewport(h, { view: () => CourseDetail(h, {}) }),
};
