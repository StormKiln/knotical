/**
 * How much of a mock exam each section gets (#338).
 *
 * WAITING ON THE INSTRUCTOR: the real exam's section weighting is not stated in the course material (the handout's
 * sample paper is organised by paper section, not by our twenty sections), and it is an open question in
 * content/instructorQuestions.ts. Until it is answered, a section's weight is its number of lessons.
 *
 * To set the real weighting, put a number against each section id here (any scale; only the ratios matter). A section
 * left out keeps its lesson count as its weight, so fill in all of them or none.
 */
export const EXAM_SECTION_WEIGHTS: Partial<Record<string, number>> = {
  // rules: 8,
  // buoys: 6,
}

/** The weight of a section in a mock exam: the table above, or its lesson count. */
export const examWeight = (sectionId: string, lessonCount: number) => EXAM_SECTION_WEIGHTS[sectionId] ?? lessonCount
