"use client";

import axios, { AxiosInstance } from "axios";

class HttpClient {
  private instance: AxiosInstance;

  constructor() {
    const baseURL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
    this.instance = axios.create({
      baseURL,
      headers: { "Content-Type": "application/json" },
    });

    // Auto inject token
    this.instance.interceptors.request.use((config) => {
      const token = localStorage.getItem("accessToken");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });
  }

  get(url: string, params?: any) {
    return this.instance.get(url, { params });
  }

  post(url: string, data?: any) {
    return this.instance.post(url, data);
  }

  put(url: string, data?: any) {
    return this.instance.put(url, data);
  }

  delete(url: string) {
    return this.instance.delete(url);
  }
}

export const httpClient = new HttpClient();
