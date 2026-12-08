import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer>
      <div className="footer-links">
        <Link to="/Home">Home</Link>
        <Link to="/Movies">Movies</Link>
        <Link to="/Series">Series</Link>
        <Link to="/My-List">My List</Link>
        <Link to="/History">Watch History</Link>
      </div>
      <span>Bingeo</span>
    </footer>
  );
}
