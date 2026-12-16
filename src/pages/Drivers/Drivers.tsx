import { Link } from "react-router";
import Standings from "../../components/Standings/Standings";

export default function Drivers() {
  return (
    <>
      <Link className="compare-link" to="/drivers/progression">
        Championship progression
      </Link>
      <Standings championship="drivers" />
    </>
  );
}
