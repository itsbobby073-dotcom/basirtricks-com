import courses from '@/data/courses.json'
import lessons from '@/data/lessons.json'
import live from '@/data/live-classes.json'

export type Course = typeof courses[number]
export type Lesson = typeof lessons[number]
export type LiveClass = typeof live.upcoming[number]

export const allCourses = courses as Course[]
export const allLessons = lessons as Lesson[]
export const liveData = live as { upcoming: LiveClass[]; recordings: any[]; announcements: { id: string; title: string; body: string }[] }

export function getCourse(id: string) { return allCourses.find(c => c.id === id) }
export function getLessons(courseId: string) { return allLessons.filter(l => l.course_id === courseId).sort((a, b) => a.order - b.order) }
export function progressKey(courseId: string) { return `lesson:progress:${courseId}` }
