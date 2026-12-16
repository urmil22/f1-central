import { NavLink } from "react-router";

export default function Navbar() {
  return (
    <>
      <NavLink to="/" aria-label="F1 Central home" className="fc-brand">
        <i aria-hidden="true" />
        F1 Central
      </NavLink>
      <nav aria-label="Main navigation">
        <NavLink to="/" end>
          Home
        </NavLink>
        <NavLink to="/calendar">Calendar</NavLink>
        <NavLink to="/drivers">Drivers</NavLink>
        <NavLink to="/constructors">Constructors</NavLink>
      </nav>
    </>
  );
}
