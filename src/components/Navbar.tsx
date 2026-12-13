import { Show, UserButton } from "@clerk/tanstack-react-start";
import { Link } from "@tanstack/react-router";
import { usePostHog } from "@posthog/react";
import { LogIn } from "lucide-react";

const isPostHogConfigured = Boolean(
  import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim(),
);

const Navbar = () => {
  const posthog = usePostHog();

  return (
    <nav className="navbar">
      <div className="brand">
        <div className="mark">
          <div className="glphy" />
        </div>
        <Link to="/">
          <span>Skild</span>
        </Link>
      </div>
      <div className="actions">
        <Show when="signed-in">
          <UserButton />
        </Show>

        <Show when="signed-out">
          {/* <SignInButton mode="modal" /> */}
          <Link
            to="/sign-in/$"
            className="btn-primary"
            onClick={() => {
              if (isPostHogConfigured) {
                posthog.capture("sign_in_clicked", { location: "navbar" });
              }
            }}
          >
            <LogIn size={16} />
            Sign in
          </Link>
        </Show>
      </div>
    </nav>
  );
};

export default Navbar;
