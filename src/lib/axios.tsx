import axios from "axios";

const authorizedAxios = axios.create({
  baseURL: "http://localhost:4000",
  headers: {
    Authorization: "Bearer dev-token",
    "Content-Type": "application/json"
  },
});

export default authorizedAxios;
