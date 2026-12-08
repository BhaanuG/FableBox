import { NavLink } from 'react-router-dom'

const links = [['Home', '/Home'], ['Movies', '/Movies'], ['Series', '/Series'], ['My List', '/My-List'], ['Downloads', '/Downloads']]

export default function MobileNav() {
  return (
    <nav className="mobile-nav">
      {links.map(([label, path]) => <NavLink key={path} to={path} end={path === '/'}><i />{label}</NavLink>)}
    </nav>
  )
}
