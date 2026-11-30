import { Link } from './transitionLinks'
import { drillSkillForSection } from '../quiz/drillPool'

/** "Quick drill" link for a section that has a drill (rules, buoys, lights, points of sail); nothing elsewhere. */
export function DrillLink({ sectionId }: { sectionId: string }) {
  const skill = drillSkillForSection(sectionId)
  if (!skill) return null
  return (
    <Link className="qd-link" to={`/drill/${skill.id}`}>
      Quick drill: {skill.title.toLowerCase()}
    </Link>
  )
}
