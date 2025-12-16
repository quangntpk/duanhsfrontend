import { httpClient } from "../../lib/httpClient";

export const classService = {
  getAll() {
    return httpClient.get("/api/Classes/GetAll");
  },

  create(data: any) {
    return httpClient.post("/api/Classes/Create", data);
  },

  update(data: any) {
    return httpClient.put("/api/Classes/Update", data);
  },

  delete(id: string) {
    return httpClient.delete(`/api/Classes/Delete/${id}`);
  },
};
