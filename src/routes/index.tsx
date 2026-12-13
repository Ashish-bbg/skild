import SkillCard from "#/components/SkillCard";
import { dummySkills } from "#/lib/dummy-skills";
import { createFileRoute, Link } from "@tanstack/react-router";
import { usePostHog } from "@posthog/react";
import { Terminal } from "lucide-react";

const isPostHogConfigured = Boolean(
  import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim(),
);

export const Route = createFileRoute("/")({ component: App });

function App() {
  const posthog = usePostHog();

  return (
    <div id="home">
      <section className="hero">
        <div className="copy">
          <h1>
            The Registry for <br />
            <span className="text-gradient">Agentic Intelligence</span>
          </h1>
          <p>
            A high-performance registry for procedural agent skills. Discover,
            publish, and operate reusable agent capabilities from a route-driven
            workspace.
          </p>
        </div>
        <div className="actions">
          <Link
            to="/skills"
            className="btn-primary"
            onClick={() => {
              if (isPostHogConfigured) {
                posthog.capture("browse_registry_clicked", {
                  location: "home_hero",
                });
              }
            }}
          >
            <Terminal size={18} />
            <span>Browse Registory</span>
          </Link>
          <Link
            to="/skills/new"
            className="btn-secondary"
            onClick={() => {
              if (isPostHogConfigured) {
                posthog.capture("publish_skill_clicked", {
                  location: "home_hero",
                });
              }
            }}
          >
            Publish Skill
          </Link>
        </div>
      </section>

      <section className="latest">
        <div className="space-y-2">
          <h2>
            Recently Created <span className="text-gradient">Skills</span>
          </h2>
          <p>
            {" "}
            Latest skills loaded from Firestore in descending creation order.
          </p>
        </div>
        <div>
          {dummySkills.length > 0 ? (
            <div className="skills-grid">
              {dummySkills.map((skill) => (
                <SkillCard key={skill.id} {...skill} />
              ))}
            </div>
          ) : (
            <p>No skills have been created yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
