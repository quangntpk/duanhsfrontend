import { httpClient } from "../../lib/httpClient";

export const userService = {
  getAll() {
    return httpClient.get("/api/User/GetAll");
  },

  create(data: any) {
    return httpClient.post("/api/User/Create", data);
  },

  update(data: any) {
    return httpClient.put("/api/User/Update", data);
  },

  delete(id: string) {
    return httpClient.delete(`/api/User/Delete/${id}`);
  }
};
