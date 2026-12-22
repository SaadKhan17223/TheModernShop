import { link } from "../router";
export default function NotFound() { return <div className="page"><div className="empty-page"><h1>That page isn't here</h1><p>The product may have sold out, or the link is old.</p><a className="btn" {...link("/shop")}>Browse everything</a></div></div>; }
