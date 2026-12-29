import { Link } from "react-router-dom";
import { EntryScreen } from "@/components/auth/EntryScreen";
import { Button } from "@/components/ui/button";

const NotFound = () => (
  <EntryScreen title="Diese Seite gibt es nicht" text="Vielleicht ist der Link veraltet.">
    <Button asChild className="w-full"><Link to="/">Zum Familienplaner</Link></Button>
  </EntryScreen>
);

export default NotFound;
