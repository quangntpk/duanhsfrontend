import { httpClient } from "../../lib/httpClient";

export const timetableService = {
  getAll() {
    return httpClient.get("/api/Timetable/GetAll");
  },

  create(data: any) {
    return httpClient.post("/api/Timetable/Create", data);
  },

  update(data: any) {
    return httpClient.put("/api/Timetable/Update", data);
  },

  delete(id: string) {
    return httpClient.delete(`/api/Timetable/Delete/${id}`);
  }
};
