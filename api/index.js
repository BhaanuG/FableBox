import { createApi } from "../server/api.js";

let api;

export default function handler(req, res) {
  const route = Array.isArray(req.query.path) ? req.query.path.join("/") : req.query.path;
  if (typeof route !== "string" || !route) return res.status(404).end();
  const url = new URL(req.url, "http://localhost");
  url.searchParams.delete("path");
  req.url = `/${route}${url.search}`;
  return (api ||= createApi(process.env))(req, res);
}
