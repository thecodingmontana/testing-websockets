import http from "node:http";
import { createIO } from "@/lib/socket/server";

const server = http.createServer();
createIO(server);

export default server;
