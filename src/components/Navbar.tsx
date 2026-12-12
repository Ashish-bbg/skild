import { Link } from "@tanstack/react-router";
import { LogIn } from "lucide-react";

import React from "react";

const Navbar = () => {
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
        <Link to="/sign-in/$" className="btn-primary">
          <LogIn size="16" />
          Sign in
        </Link>
      </div>
    </nav>
  );
};

export default Navbar;
