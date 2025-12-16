import { httpClient } from "../../lib/httpClient";

export const subjectsService = {
  getAll() {
    return httpClient.get("/api/Subjects/GetAll");
  },

  create(data: any) {
    return httpClient.post("/api/Subjects/Create", data);
  },

  update(data: any) {
    return httpClient.put("/api/Subjects/Update", data);
  },

  delete(id: string) {
    return httpClient.delete(`/api/Subjects/Delete/${id}`);
  }
};
