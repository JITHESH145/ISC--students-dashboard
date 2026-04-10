import React, { useState, useEffect, useRef, useCallback } from "react";
import * as XLSX from "xlsx";
import { getDoc, setDoc, onSnapshot } from "firebase/firestore";
import { boardRef, annRef } from "./firebase";

/* ─── AUTH ─── */
// Passwords stored as SHA-256 hashes — never as plain text
// PW1 hash = SHA256("8129951468"), PW2 hash = SHA256("9778557529")
const PW1_HASH = "8ae6acfea5e6205a3e61186f142a7b9615b0dd527a5e41400f96a9d79b94aaca";
const PW2_HASH = "3b0845dc4cb6aba30f32acd3062422439d3051cf645e54473ab09c40a42ac3af";
const STORAGE_KEY = "isc_v5";
const SESSION_MS = 30 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 min lockout
const SMS_CONFIRM_PW = "1234";

// Constant-time string comparison to prevent timing attacks
async function hashPassword(pw) {
  const msgBuffer = new TextEncoder().encode(pw);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}
function safeCompare(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/* ─── LOGO ─── */
const LOGO = "data:image/jpeg;base64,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";

const NEW_LOGO = "data:image/png;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAUDBAQEAwUEBAQFBQUGBwwIBwcHBw8LCwkMEQ8SEhEPERETFhwXExQaFRERGCEYGh0dHx8fExciJCIeJBweHx7/2wBDAQUFBQcGBw4ICA4eFBEUHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh7/wAARCADhAOEDASIAAhEBAxEB/8QAHQABAAEFAQEBAAAAAAAAAAAAAAgDBAUGBwECCf/EAE8QAAEDAgIBDA4FCQgDAAAAAAABAgMEBQYRBwgSFyExN0FRcnWUsRMUIjQ1VFZhcXN0k7KzNlJTgZIyM0NVYpHR0uIVFkKClaGioyRjwf/EABwBAQABBQEBAAAAAAAAAAAAAAAGAQIEBQcIA//EADsRAAIBAQQFBwsEAgMAAAAAAAABAgMEBRExBhIhUXEzQVJhkaGxBxMVMjRTcoGSwdEXIiM1ssIUYvD/2gAMAwEAAhEDEQA/AJlgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFFaqlauS1MKL53oCqTeRWBR7bpPGoPeIO26TxqD3iFMUV1JbisCj23SeNQe8Qdt0njUHvEGKGpLcVgUe26TxqD3iDtuk8ag94gxQ1JbisCj23SeNQe8Qdt0njUHvEGKGpLcVgUe26TxqD3iDtuk8ag94gxQ1JbisCj23SeNQe8Qdt0njUHvEGKGpLcVgUUq6VVySphVeWhWRUVEVFRUXcVCpRprMA+JZYomo6WRkaKuSK5yJtnx23SeNQe8QYhRbyRWB4xzXtRzHI5q7iouaKegoAAAAAAAAAAAAFVERVVURE3TgulHT3HR1EtqwQyCrkYqtkuUqa6JF4om/4+Uvc8SOQ81UmPZqSNuCLTOsb6iLslzkauSpG78mHP9rbV3myTccpHQ09ut0oy83T+bOoaIaIUq9KNttqxT9WPNhve/HmWWG144mXv+KMSYgmdLer7cK5XbasknXsaeiNMmJ9yIYVYYlXNYmKvnah9g0zbk8WdSpU4UY6tNKK3LYu4p9gg+xj/AAoOwQfYx/hQqGRw3YrviO7xWqyUMtbVybesYm0xvC5zl2mtTjXrCTbwRWpWVOLnOWCWbb2IxXYIPsY/woXdnstZeapaW0WiouM6KiOjpaZZVbnx61FyTzqSU0faALJbY46zF0yXis2ndrRqraaNeJeGT78kX6p2O3UNFbaRlHb6OnpKaNMmRQRoxjfQibRs6N1zksZvAgF6eUOy0JOFki6j3t4R+XO+7iRBtGg3SBcGI92H6Wgau4tZURtX9zdcqfuLrEugnFVgw1W32skscsNFC6eaKCV7n6xqZuVM40RckzXd4CXhrOlePsujHE8e13VpqU2/VOMqV2UYwb24keoaf3pXtVODUVFySeCeTfW2Qb7BB9jH+FB2CD7GP8KFQGhOx6z3lPsEH2Mf4UHYIPsY/wAKFQAaz3lPsEH2Mf4UHYIPsY/woVABrPeU0hhRc0ijReShlLLfL1ZZmzWe719ve1c//HqHMRfS1FyX0KimPBVNp4osqQjUjqzWK69p3LR/p1ll1tm0hUkFwoJe4dXNgRVan/tiRNa5ONWomX1VMppd0M4euGH5MWYEpqdkiQ9supafJ0FVFlnrostprsttEb3K7mSKuZHk7VqY8fTWy9swZcpldb65yrQq5fzE67asT9l+3/m5SmwoV1W/ir7ccnzohN73PUurG8bpeo47ZQXqyXPsyWzuywefb9DO9PhbmqD4ENtLSzW+mtVrp7dRsSOmp26yFiJkjGcDUTiRNr7i7N9TjqwUXzHG7ZWVe0VKscpNvteIABeYwAAAAAACqiIqquSIChclVLdUqm6kT+pQysVi0iCmL7vLiDFd1vczlc6tq5JW58DFdkxv3MRqfcYsp0ve0XITqKhDnJyeLPUNOlGlFU4ZLYuCAA9CKq8SJmqlC8zeB8L3XGGI6ex2iNFmk7uSVydxBGmWukd5kzTa4VVE4SY2jzBdmwRYmWy0w5vdk6pqXonZah/1nL1JuJwGD0E4EZgrB8a1ULUvNejZq5/Cxd1sWfExFy86q5eE6CSKw2RUo68vWfccP0v0lneVd2ehL+GL+prn4bu0ABVREVVXJENgQoGEx+zsmBL/AB/WtlQn/U45fpG0+W2z1stswtRMu9TE5WyVUj1bTNcm6jctuTLzZJxKpybEembH98oamhnuVLSU1SxY5Y6OlRmbFTJW65yucmaLlmiovnNfXvCjFOOOPAml0aGXpaJQruKhHFP9zweHBJvtwOeM22ovmPQCOncQAAAAAAAAAfUM1RTTx1VJK6Kpge2WGRu6x7VzaqehURT5AKNJ5k98OXKO8Yft13iTJlbSxVDU4ke1HZf7l+anobVV0UYWVf1VT/AhthL6ctaCe88yW2kqNpqU45Rk12MAAvMYAAAAAAFvc/BtV6l/UpcFvc/BtV6l/UpR5F0PWR+ftL3tFyE6ioU6XvaLkJ1FQhyyPUks2Doep5wy3EmkyjdPGj6O1tWunRUzRzmqiRt/GqO9DFOeEmNSLaG0+Ebre3sRJK6t7Cx3HHE1Mv8Ak9/7jLsVLzlaKfEjeldvdhuqrOL/AHP9q+ezwxZ24AEnPPoI8apPSdN2xUYHsE6xtamsulSxclXNPzDV9C90vn1v1jtWkG/JhjBV3v2ta59HSufE1dx0m4xq+lytT7yDE0s1RPJUVErpp5Xuklkduve5c3OXzqqqpq7ytDhFU45vwOhaBXHTtdaVsrLGMHgl/wBs8fku9rcfCbSZHoBoTsYAAAAAAAAAAAAAABNnQzvT4W5qg+BDbTUtDO9PhbmqD4ENtJbQ5OPBHmi8/ba3xS8WAAfUwQAAAAAAW9z8G1XqX9SlwW9z8G1XqX9SlHkXQ9ZH5+0ve0XITqKhTpe9ouQnUVCHLI9SSzYJkanmjSi0PWBqbs0clQq8fZJXvT/ZyENyamhDejwvzdF1G0upfyt9Rz3yjSau+nHmc/8AWRuQAN8cbOYapinutbo1/s60W2vuE1TXQtkjo6d8zkY3N+aoxFVEza3b3NtCMn9zMZ+RuJf9IqP5CdQMC02BV567lgTG49MKtz2X/jwpKSxbxbfPh+CCv9zMZ+RuJf8ASKj+QtLpYb9aYWz3aw3a3RPdrGyVdDLC1zss8kV7URVyRVy8yk9Tluql3o6r2ym+Yhh1rsjTpuWtkSe69Pa9ttlKzyopKckscXsx2EXLHYb3fZJY7LZ6+5OhRFl7WgdIjM9zXKiZJnkuWe7kvEZXY+x35H3vob/4HbdR79GMQc4t+U07mUs93Rq01NyzPpfmnFou631LLClFqOG1t7kyD+x9jvyPvfQ3/wABsfY78j730N/8CcAPv6Jh0mar9SLX7mPayD+x9jvyPvfQ3/wGx9jvyPvfQ3/wJwAeiYdJj9SLX7mPayDFdgjGVDRy1lZhW8wU8LVfLK+jfrWNTdcq5bSJwrwGAJ83/bsVf7NJ8KkAqbvaLkJ1GBbbKrO1g8cSZaK6RVb7hVlUgouDWXPjjv4FQAGCSwmzoZ3p8Lc1QfAhtpqWhnenwtzVB8CG2ktocnHgjzRefttb4peLAAPqYIAAAAAALe5+Dar1L+pS4Le5+Dar1L+pSjyLoesj8/aXvaLkJ1FQp0ve0XITqKhDlkepJZsE1NCG9Hhfm6LqIVk1NCG9Hhfm6LqNrdXKS4HO/KN7BS+P7M3IAG9OOgAAA5bqpd6Kq9spvmIdSOW6qXeiqvbKb5iGPa+QnwZutHP7azfHHxNe1Hv0XxBzi35TTuZwzUe/RfEHOLflNO5llh9niZWl/wDc1+K/xQABlkbAAALK/eA6/wBmk+FSAVN3tFyE6ift+8B1/s0nwqQCpu9ouQnUaW9s4fP7HWPJryVp4x/2KgANOdNJs6Gd6fC3NUHwIbaaloZ3p8Lc1QfAhtpLaHJx4I80Xn7bW+KXiwAD6mCAAAAAAC3ufg2q9S/qUuC3ufg2q9S/qUo8i6HrI/P2l72i5CdRUKdL3tFyE6ioQ5ZHqSWbBNTQhvR4X5ui6iFZNTQhvR4X5ui6ja3VykuBzvyjewUvj+zNyABvTjoAAAOW6qXeiqvbKb5iHUjluql3oqr2ym+Yhj2vkJ8GbrRz+2s3xx8TXtR79F8Qc4t+U07mcM1Hv0XxBzi35TTuZZYfZ4mVpf8A3Nfiv8UAAZZGwAACyv3gOv8AZpPhUgFTd7RchOon7fvAdf7NJ8KkAqbvaLkJ1GlvbOHz+x1jya8laeMf9ioADTnTSbOhnenwtzVB8CG2mpaGd6fC3NUHwIbaS2hyceCPNF5+21vil4sAA+pggAAAAAAt7n4NqvUv6lLgt7n4NqvUv6lKPIuh6yPz9pe9ouQnUVCnS97RchOoqEOWR6klmwTU0Ib0eF+bouohWb5hbS5jnDdjp7Lba6jdR0yK2FtRSo9zG5561FRU2k4M8+IzbDaI0Jty3ET0uuS0XxZYUrO0nGWO3Zswa3MmUCJGzzpG8atXQf6hs86RvGrV0H+o2npSj1nPv09vXfDtf4JbgiRs86RvGrV0H+obPOkbxq1dB/qHpSj1j9Pb13w7X+CW5y3VS70VV7ZTfMQ41s86RvGrV0H+owWNtJ2MMY2ptqvdZTLRpIkqxU9Okevcn5OuXNVVE3cuP0IfKveNKdOUVji0bK59B7xslvo2io46sJJvBvmeO47DqPfoviDnFvymncyDuCsdYowaypjw9ckpY6pUdNG6FkjXORMkdk5FyXLa2t3h3ENj2b9JP67p+gxfyllmvClSpKEk8UZN/aFW+8LwqWmlKOrLDDFvHJLosl+CIGzfpJ/XdP0GL+U7LqcMYYnxjRXqrxDXMqmU00UUGtgZHrVVqud+SiZ7StMyjb6daahFPEi96aG267LLK01pRcY4ZN47Xh0UdaABmkTLK/eA6/2aT4VIBU3e0XITqJ5Y3rG27Bd7uD/yaa3zyr/ljcv/AMIHxN1kTGfVaiGkvZ/uiuJ1nybRao2iXNjHwf5PoAGoOmE2dDO9PhbmqD4ENtNS0M70+FuaoPgQ20ltDk48EeaLz9trfFLxYAB9TBAAAAAABb3PwbVepf1KXBb3PwbVepf1KUeRdD1kfn7S97RchOoqFOl72i5CdRUIcsj1JLNgAAoAAAAAAAAAAAACXupvw/JYtF1HJUR9jqbnI6ukRUyVGvySP/raxfvOB6EdHlRjnELZqqNzLFRSItbKqbUq7SpC3zrta7iavGqExGNaxjWMajWtTJERMkROI3N10Hi6r+Ry7yhXzBxjd9N4vHWl1bl349h6ADcnKznmqMujbZoju7ddlJWoyjYnH2RyI7/hrl+4h4dz1XGI21V6teFoHo5tExaypRF/SPTWxp6Ubrl9D0OGEcvGpr12lzbDumg1hdluqM5LbUbl8sl3LH5gAGATEmzoZ3p8Lc1QfAhtpqWhnenwtzVB8CG2ktocnHgjzRefttb4peLAAPqYIAAAAAALe5eDqn1L+pS4PHtR7FY5M2uTJUDKxeDTPz2pe9ouQnUVC8vltls17r7PM1WyUNTJTOzTLPWOVqL6FRM/vLMh2GGxnqOM41Epxye0AAoVAAAAAAAAAMvZML4lvkbZbPh6610LnK1JoaR7olVN1OyZa3a9J0rAmgTE10qop8TubZaBFzfE2RslS9OJNbm1npVVVPqnadT65H6HsPqifoZE/dK83w3lnu2m4xnJ447Tkd96dW+nXq2ahFQ1ZOOOb2PDh3MsMP2e2WCz09ptFJHSUVO3WxxMTaThVVXdVVXNVVdtVVVUvwDapJLBHOJzlUk5zeLebfODEYxxBb8L4brb7c362npY9drUXupHbjWN/acuSJ6S/uVbSW6gmr6+pipqWBivlmlcjWsam6qqpEXTdpInx3eW09EskNhonqtLG5MnTP3FmenAuWaNTgRVz21VExbXalQh1vIkOjWj9W+LSo4YU4+s/sut92ZpOILtW36+117uLkdV1syzS5biZ7jU8zUyanmRCxAIy228WegIQjTioRWCWxcAAeLrlTJjHPeu01rUzVy8CJ5yhcTa0NbWifC2f6qg+BDbTFYNta2TCVos65a6ioYad2XCrGIir+9DKkvpR1YJPceZLdUjVtVSpHJyb7WAAXmKAAAAAAAAARr1U+CJaO7sxrQQK6kq9bFcNan5qVERrHr5nJk3PjRPrHDSf9wo6W4UM9DXU8VTTTsWOWKRqOa9qpkqKi7qEZNKOg28WaomuOEopbpbFzd2qi66pgTiRP0jU4Mu68y7po7fYpKTqQWKeZ1vQ7Syi6EbDbJaso7It5Ncyb5mslvXXnxsHszHw1D6eaN8U8a5SRSNVr2LxK1dtF9J4ak6UAAAAAAAAATB1Nr0k0OWbLPJrqhu7xTyIdFIsaLNNMeCsFw4emw9JXLTyyvilZUpGjke9X5ORWrtorl3ODIydz1SF8la5ttwxb6VV3HVFS+bL7kRnWSCjbqEKUU3tSRxa9ND72tV416lOn+2U5NNyjk22ufHuJKGm4+0l4TwZG9lyuDZ69EzbQ0ypJO7izTPJiedyohGDE+lXHuIWuiq8QTUtO7dgoE7Xb+Jvdr6FcqGk5Jmq8Krmq8a8Z8Kt67MKa7TbXZ5OmpKVuqbOjH8v7L5m8aUNJd/x5U9jqndpWmN+uhoInZtzTcdI7/G7/ZOBOFdIANTOcqktaTxZ0qyWOhY6So0IqMVzL/2fXmADzNNc1ufdOXJqcKrxIWGSenUdTlgiXE2Mo7zVwr/AGTaJGyvc5O5lnTbjjTjy2nrxZN+sfOjXQxiXE88VVd4ZrJac83STs1tRKnEyNUzTlORE4kcSmw3ZLZh2y09ns9Iylo6dutYxvDxuVd1XKu2qrtqps7FYpTkpzWCXec/0t0soWahKyWSWtUlsbWUVz7d/N1ZsyIAN+caAAAAAAAAAAAAAAAMbesP2K9sRt5s1vuKJuds0zJMvRrkXIwLtF2jtzs1wbZkXzUzU6jcAWSpwk8WkZVK3WqjHVp1JRXU2jTdizR15G2fo6DYs0deRtn6OhuQLfM0+iuw+3pa3+/n9T/JpuxZo68jbP0dBsWaOvI2z9HQ3IDzNPorsHpa3+/n9T/JpuxZo68jbP0dBsWaOvI2z9HQ3IDzNPorsHpa3+/n9T/JpuxZo68jbP0dBsWaOvI2z9HQ3IDzNPorsHpa3+/n9T/JpuxZo68jbP0dBsWaOvI2z9HQ3IDzNPorsHpa3+/n9T/JpuxZo68jbP0dBsWaOvI2z9HQ3IDzNPorsHpa3+/n9T/JpyaLdHaKipg2zZpx0yKZmyYWw1Y3a+z4ftdvf9enpWMd+9EzMwC5UoReKSPlVvC11Y6tSrJrrk39wAC8xAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD//Z";

/* ─── DATA DEFAULTS ─── */
const DEFAULT_CATS = [
  { id: "c1", name: "Academics",     color: "#6C63FF", icon: "📚" },
  { id: "c2", name: "Sports",        color: "#FF6584", icon: "⚽" },
  { id: "c3", name: "Creativity",    color: "#FF9F43", icon: "🎨" },
  { id: "c4", name: "Leadership",    color: "#00D2D3", icon: "👑" },
  { id: "c5", name: "Participation", color: "#54A0FF", icon: "🙌" },
];

const BLANK = {
  campName: "Quest 50",
  students: [],
  deleted: [],
  categories: DEFAULT_CATS,
  released: false,
  releasedCats: "all",
  announcement: "",
  resources: [],
  smsSent: [],
  auditLog: [],
};

const AVC = ["#FF6B6B","#4ECDC4","#45B7D1","#96CEB4","#F7DC6F","#DDA0DD","#98D8C8","#FFEAA7","#FF9FF3","#48DBFB","#F8B739","#26C281"];
const MEDALS = ["🥇","🥈","🥉"];
const RC = ["#FFD700","#C0C0C0","#CD7F32"];
const RG = ["rgba(255,215,0,.5)","rgba(192,192,192,.35)","rgba(205,127,50,.35)"];

/* ── responsive hook ── */
function useIsMobile() {
  const [w, setW] = React.useState(typeof window !== "undefined" ? window.innerWidth : 1024);
  React.useEffect(() => {
    const h = () => setW(window.innerWidth);
    window.addEventListener("resize", h, { passive: true });
    return () => window.removeEventListener("resize", h);
  }, []);
  return w < 768;
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,5).toUpperCase();
const mkAva = n => { const w = n.trim().split(" "); return (w.length >= 2 ? w[0][0] + w[w.length-1][0] : n.slice(0,2)).toUpperCase(); };
const mkTs = () => new Date().toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" });

/* ─── TOAST ─── */
function Toast({ msg, type, done }) {
  useEffect(() => { const t = setTimeout(done, 3200); return () => clearTimeout(t); }, []);
  const bg = { error: "#e74c3c", warn: "#e67e22", info: "#2980b9", success: "#6C63FF" }[type] || "#6C63FF";
  return (
    <div style={{ position:"fixed", top:20, right:20, zIndex:99999, background:bg, color:"#fff", padding:"12px 20px", borderRadius:12, fontWeight:700, fontSize:13, boxShadow:"0 8px 30px rgba(0,0,0,.5)", maxWidth:340, animation:"fadeUp .3s ease" }}>
      {msg}
    </div>
  );
}

/* ─── MODAL WRAPPER ─── */
function Modal({ onClose, children, width = 440 }) {
  const mob = typeof window !== "undefined" && window.innerWidth < 768;
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.85)", backdropFilter:"blur(10px)", display:"flex", alignItems: mob ? "flex-end" : "center", justifyContent:"center", zIndex:9000, padding: mob ? 0 : 16 }}
      onClick={onClose}>
      <div style={{ background:"linear-gradient(145deg,#12102a,#1c1840)", border:"1px solid rgba(108,99,255,.4)", borderRadius: mob ? "20px 20px 0 0" : 22, padding: mob ? "24px 18px 32px" : 32, width:"100%", maxWidth: mob ? "100%" : width, maxHeight: mob ? "92vh" : "88vh", overflowY:"auto", boxShadow:"0 24px 60px rgba(0,0,0,.6)" }}
        onClick={e => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

/* ─── CONFIRM MODAL ─── */
function ConfirmModal({ icon, title, message, confirmLabel, confirmColor, onConfirm, onCancel }) {
  const color = confirmColor || "#6C63FF";
  return (
    <Modal onClose={onCancel} width={400}>
      <div style={{ textAlign: "center" }}>
        <div style={{ width: 64, height: 64, borderRadius: 18, background: `${color}22`, border: `2px solid ${color}55`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, margin: "0 auto 16px" }}>{icon || "⚠️"}</div>
        <div style={{ fontSize: 18, fontWeight: 900, marginBottom: 10 }}>{title || "Are you sure?"}</div>
        <div style={{ color: "rgba(255,255,255,.5)", fontSize: 13, lineHeight: 1.75, marginBottom: 26, maxWidth: 320, margin: "0 auto 26px" }}>{message}</div>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onCancel} style={{ flex: 1, padding: "12px", borderRadius: 10, border: "1px solid rgba(255,255,255,.12)", background: "rgba(255,255,255,.05)", color: "rgba(255,255,255,.5)", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Cancel</button>
          <button onClick={onConfirm} style={{ flex: 1, padding: "12px", borderRadius: 10, border: "none", background: color, color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer", boxShadow: `0 4px 14px ${color}55` }}>{confirmLabel || "Confirm"}</button>
        </div>
      </div>
    </Modal>
  );
}


function GateModal({ label, gatePw, setGatePw, gatePwErr, setGatePwErr, onConfirm, onCancel }) {
  function submit() {
    if (gatePw === "1234") { onConfirm(); }
    else { setGatePwErr("Wrong password"); setGatePw(""); }
  }
  return (
    <Modal onClose={onCancel} width={380}>
      <div style={{ textAlign: "center" }}>
        <div style={{ width: 60, height: 60, borderRadius: 16, background: "rgba(255,107,107,.18)", border: "2px solid rgba(255,107,107,.45)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, margin: "0 auto 14px" }}>🔑</div>
        <div style={{ fontSize: 17, fontWeight: 900, marginBottom: 6 }}>Password Required</div>
        <div style={{ color: "rgba(255,255,255,.45)", fontSize: 12, marginBottom: 20 }}>Enter password to: <strong style={{ color: "#FF9F43" }}>{label}</strong></div>
        <input type="password" placeholder="Enter password" value={gatePw}
          onChange={e => { setGatePw(e.target.value); setGatePwErr(""); }}
          onKeyDown={e => e.key === "Enter" && submit()}
          style={{ width: "100%", boxSizing: "border-box", padding: "13px 16px", borderRadius: 10, fontSize: 16, textAlign: "center", letterSpacing: 6, background: "rgba(255,255,255,.07)", border: `2px solid ${gatePwErr ? "#e74c3c" : "rgba(108,99,255,.4)"}`, color: "#fff", outline: "none", marginBottom: 8 }}
          autoFocus/>
        {gatePwErr && <div style={{ color: "#e74c3c", fontSize: 12, marginBottom: 10 }}>{gatePwErr}</div>}
        <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
          <button onClick={onCancel} style={{ flex: 1, padding: "11px", borderRadius: 10, border: "1px solid rgba(255,255,255,.1)", background: "rgba(255,255,255,.05)", color: "rgba(255,255,255,.4)", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Cancel</button>
          <button onClick={submit} style={{ flex: 1, padding: "11px", borderRadius: 10, border: "none", background: "linear-gradient(135deg,#FF6B6B,#e74c3c)", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Unlock & Proceed</button>
        </div>
      </div>
    </Modal>
  );
}

function Confetti({ on }) {
  if (!on) return null;
  return (
    <div style={{ position:"fixed", inset:0, pointerEvents:"none", zIndex:99990, overflow:"hidden" }}>
      {Array.from({ length:60 }, (_, i) => (
        <div key={i} style={{ position:"absolute", top:"-10px", left:`${Math.random()*100}%`, width:`${5+Math.random()*8}px`, height:`${5+Math.random()*8}px`, background:["#FFD700","#FF6B6B","#4ECDC4","#6C63FF","#FF9F43","#FF6584"][i%6], borderRadius:i%2?"50%":"2px", animation:`fall ${1.8+Math.random()*1.5}s ease-in ${Math.random()*2}s forwards` }} />
      ))}
      <style>{`@keyframes fall{0%{transform:translateY(0)rotate(0);opacity:1}100%{transform:translateY(110vh)rotate(720deg);opacity:0}}`}</style>
    </div>
  );
}

/* ════════════════ MAIN APP ════════════════ */
export default function App() {
  const isMobile = useIsMobile();

  /* ── auth ── */
  const [authStep, setAuthStep] = useState(0); // 0=out 1=half 2=in
  const [pw, setPw] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [shake, setShake] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState(0);
  const timerRef = useRef(null);
  const pwInputRef = useRef(null);

  /* ── core data ── */
  const [D, setD] = useState(BLANK);
  const [ready, setReady] = useState(false);

  /* ── ui ── */
  const [view, setView] = useState("board"); // board | faculty
  const [tab, setTab] = useState("manage");
  const [q, setQ] = useState("");
  const [toast, setToast] = useState(null);
  const [confetti, setConfetti] = useState(false);
  const [anim, setAnim] = useState({});
  const [activeCat, setActiveCat] = useState(null);
  const [pts, setPts] = useState({});
  const [detail, setDetail] = useState(null);
  const [editCamp, setEditCamp] = useState(false);
  const [tmpCamp, setTmpCamp] = useState("");
  const [annDraft, setAnnDraft] = useState("");

  /* ── add student ── */
  const [nName, setNName] = useState("");
  const [nMobile, setNMobile] = useState("");

  /* ── category form ── */
  const [nCatName, setNCatName] = useState("");
  const [nCatColor, setNCatColor] = useState("#6C63FF");
  const [nCatIcon, setNCatIcon] = useState("⭐");

  /* ── sms ── */
  const [smsBody, setSmsBody] = useState("");
  const [smsTarget, setSmsTarget] = useState("all");
  const [showSmsConfirm, setShowSmsConfirm] = useState(false);
  const [smsPw, setSmsPw] = useState("");
  const [smsPwErr, setSmsPwErr] = useState("");

  /* ── confirm popups ── */
  const [confirmAction, setConfirmAction] = useState(null); // { message, onConfirm }

  /* ── announcement history ── */
  const [annHistory, setAnnHistory] = useState([]);

  /* helper: save announcement history to Firestore + localStorage cache */
  const saveAnnHistory = useCallback((arr) => {
    setAnnHistory(arr);
    try { localStorage.setItem("isc_ann_history", JSON.stringify(arr)); } catch {}
    setDoc(annRef, { history: arr }).catch(() => {});
  }, []);

  /* ── content ── */
  const [resTitle, setResTitle] = useState("");
  const [resType, setResType] = useState("link");
  const [resUrl, setResUrl] = useState("");
  const [resText, setResText] = useState("");
  const [resFile, setResFile] = useState(null);
  const resFileRef = useRef();

  /* ── import ── */
  const impRef = useRef();
  const remRef = useRef();
  const [impResult, setImpResult] = useState(null);
  const [remResult, setRemResult] = useState(null);
  const [singleRemMobile, setSingleRemMobile] = useState("");

  /* ── bulk marks import ── */
  const bulkMarksRef = useRef();
  const [bulkMarksPreview, setBulkMarksPreview] = useState(null);
  const [bulkMarksResult, setBulkMarksResult] = useState(null);

  /* ── release category filter ── */
  const [releaseFilter, setReleaseFilter] = useState("all"); // "all" | catId

  /* ── password-gate for sensitive actions ── */
  const [gateAction, setGateAction] = useState(null); // { label, onConfirm }
  const [gatePw, setGatePw] = useState("");
  const [gatePwErr, setGatePwErr] = useState("");

  /* ── load from Firestore (with localStorage fallback) ── */
  useEffect(() => {
    (async () => {
      try {
        // Try Firestore first
        const snap = await getDoc(boardRef);
        if (snap.exists()) {
          setD({ ...BLANK, ...snap.data() });
        } else {
          // Fall back to localStorage cache (first-time migration)
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const saved = JSON.parse(raw);
            const migrated = { ...BLANK, ...saved };
            setD(migrated);
            // Push existing localStorage data to Firestore
            await setDoc(boardRef, migrated);
          }
        }
        // Load announcement history
        const annSnap = await getDoc(annRef);
        if (annSnap.exists() && annSnap.data().history) {
          setAnnHistory(annSnap.data().history);
        } else {
          // Migrate from localStorage if exists
          try {
            const annRaw = JSON.parse(localStorage.getItem("isc_ann_history") || "[]");
            if (annRaw.length) {
              setAnnHistory(annRaw);
              await setDoc(annRef, { history: annRaw });
            }
          } catch {}
        }
      } catch (e) {
        // Firestore unavailable — fall back to localStorage
        console.warn("Firestore load failed, using localStorage:", e);
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) setD({ ...BLANK, ...JSON.parse(raw) });
          const annRaw = JSON.parse(localStorage.getItem("isc_ann_history") || "[]");
          setAnnHistory(annRaw);
        } catch {}
      }
      setReady(true);
    })();
  }, []);

  /* ── real-time listener: students see live updates without refreshing ── */
  useEffect(() => {
    if (authStep === 2) return;  // faculty uses their own local state
    const unsub = onSnapshot(boardRef, (snap) => {
      if (snap.exists()) {
        setD(prev => ({ ...BLANK, ...snap.data() }));
      }
    }, (err) => console.warn("Realtime listener error:", err));
    return () => unsub();
  }, [authStep]);

  /* ── save to Firestore + localStorage cache ── */
  const save = useCallback(nd => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(nd)); } catch (e) {}
    setDoc(boardRef, nd).catch(e => console.error("Firestore save failed:", e));
  }, []);

  const upd = useCallback(fn => {
    setD(prev => {
      const next = typeof fn === "function" ? fn(prev) : { ...prev, ...fn };
      save(next);
      return next;
    });
  }, [save]);

  /* ── valid activeCat ── */
  useEffect(() => {
    if (!ready) return;
    if (!activeCat || !D.categories.find(c => c.id === activeCat)) {
      setActiveCat(D.categories[0]?.id || null);
    }
  }, [D.categories, ready]);

  /* ── score animation ── */
  useEffect(() => {
    if (!D.released) { setAnim({}); return; }
    let f = 0;
    const iv = setInterval(() => {
      f++;
      const e = 1 - Math.pow(1 - Math.min(f / 65, 1), 3);
      setAnim(Object.fromEntries(D.students.map(s => [s.id, Math.round(s.points * e)])));
      if (f >= 65) clearInterval(iv);
    }, 16);
    return () => clearInterval(iv);
  }, [D.released]);

  /* ── security: disable right-click & detect devtools ── */
  useEffect(() => {
    const noCtx = e => e.preventDefault();
    const noKeys = e => {
      // Block F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+U, Ctrl+S
      if (e.key === "F12" ||
          (e.ctrlKey && e.shiftKey && ["i","I","j","J","c","C"].includes(e.key)) ||
          (e.ctrlKey && ["u","U","s","S"].includes(e.key))) {
        e.preventDefault(); return false;
      }
    };
    document.addEventListener("contextmenu", noCtx);
    document.addEventListener("keydown", noKeys);
    return () => {
      document.removeEventListener("contextmenu", noCtx);
      document.removeEventListener("keydown", noKeys);
    };
  }, []);

  /* ── session ── */
  const resetTimer = useCallback(() => {
    clearTimeout(timerRef.current);
    if (authStep === 2) timerRef.current = setTimeout(() => { setAuthStep(0); setView("board"); say("Session expired – logged out", "warn"); }, SESSION_MS);
  }, [authStep]);

  useEffect(() => { resetTimer(); return () => clearTimeout(timerRef.current); }, [authStep]);
  useEffect(() => {
    if (authStep !== 2) return;
    window.addEventListener("mousemove", resetTimer);
    window.addEventListener("keydown", resetTimer);
    return () => { window.removeEventListener("mousemove", resetTimer); window.removeEventListener("keydown", resetTimer); };
  }, [authStep, resetTimer]);

  /* re-focus password input whenever step changes so step-2 typing works */
  useEffect(() => {
    if (authStep === 0 || authStep === 1) {
      const t = setTimeout(() => { pwInputRef.current && pwInputRef.current.focus(); }, 80);
      return () => clearTimeout(t);
    }
  }, [authStep]);

  const say = (msg, type = "success") => setToast({ msg, type, k: Date.now() });
  const log = act => upd(p => ({ ...p, auditLog: [{ id: uid(), act, ts: mkTs() }, ...p.auditLog].slice(0, 200) }));

  /* ── auth ── */
  async function handlePw() {
    const now = Date.now();
    if (now < lockoutUntil) {
      const mins = Math.ceil((lockoutUntil - now) / 60000);
      setPwErr(`Too many attempts. Try again in ${mins} min.`);
      doShake(); return;
    }
    const v = pw.trim();
    const hashed = await hashPassword(v);
    if (authStep === 0) {
      if (safeCompare(hashed, PW1_HASH)) {
        setAuthStep(1); setPw(""); setPwErr(""); setLoginAttempts(0);
      } else {
        const attempts = loginAttempts + 1;
        setLoginAttempts(attempts);
        if (attempts >= MAX_LOGIN_ATTEMPTS) {
          setLockoutUntil(Date.now() + LOCKOUT_MS);
          setPwErr(`Too many failed attempts. Locked for 15 minutes.`);
          setLoginAttempts(0);
        } else {
          setPwErr(`Incorrect password. ${MAX_LOGIN_ATTEMPTS - attempts} attempt${MAX_LOGIN_ATTEMPTS - attempts !== 1 ? "s" : ""} remaining.`);
        }
        doShake(); setPw("");
      }
    } else {
      if (safeCompare(hashed, PW2_HASH)) {
        setAuthStep(2); setPw(""); setPwErr(""); setLoginAttempts(0); setView("faculty"); log("Faculty logged in");
      } else {
        const attempts = loginAttempts + 1;
        setLoginAttempts(attempts);
        if (attempts >= MAX_LOGIN_ATTEMPTS) {
          setLockoutUntil(Date.now() + LOCKOUT_MS);
          setPwErr(`Too many failed attempts. Locked for 15 minutes.`);
          setLoginAttempts(0); setAuthStep(0);
        } else {
          setPwErr(`Incorrect password. ${MAX_LOGIN_ATTEMPTS - attempts} attempt${MAX_LOGIN_ATTEMPTS - attempts !== 1 ? "s" : ""} remaining.`);
        }
        doShake(); setPw("");
      }
    }
  }
  function doShake() { setShake(true); setTimeout(() => setShake(false), 500); }
  function logout() { setAuthStep(0); setView("board"); log("Faculty logged out"); }

  /* ── derived ── */
  const getDisplayScore = (s) => D.releasedCats === "all" ? s.points : (s.categoryPoints?.[D.releasedCats] || 0);
  const sorted = [...D.students].sort((a, b) => getDisplayScore(b) - getDisplayScore(a));
  const maxPts = Math.max(...D.students.map(s => getDisplayScore(s)), 1);
  const filter = s => !q || s.name.toLowerCase().includes(q.toLowerCase()) || s.mobile.includes(q);

  /* ── students ── */
  function addStudent() {
    if (!nName.trim()) { say("Name required", "error"); return; }
    if (!/^\d{7,15}$/.test(nMobile.trim())) { say("Valid mobile required (7-15 digits)", "error"); return; }
    const existingOwner = D.students.find(s => s.mobile === nMobile.trim());
    if (existingOwner) { say(`Mobile ${nMobile.trim()} is already assigned to: ${existingOwner.name}`, "error"); return; }
    setConfirmAction({
      message: `Add student "${nName.trim()}" with mobile ${nMobile.trim()}?`,
      onConfirm: () => {
        const s = { id: uid(), name: nName.trim(), mobile: nMobile.trim(), points: 0, avatar: mkAva(nName), categoryPoints: {}, color: AVC[D.students.length % AVC.length], addedAt: mkTs(), history: [] };
        upd(p => ({ ...p, students: [...p.students, s] }));
        log(`Added: ${s.name} (${s.mobile})`);
        setNName(""); setNMobile("");
        say(`✅ ${s.name} added`);
      }
    });
  }

  function delStudent(id) {
    const s = D.students.find(x => x.id === id); if (!s) return;
    setConfirmAction({
      message: `Remove "${s.name}" from the board? They will be moved to Trash.`,
      onConfirm: () => {
        upd(p => ({ ...p, students: p.students.filter(x => x.id !== id), deleted: [{ ...s, deletedAt: mkTs() }, ...p.deleted] }));
        log(`Deleted: ${s.name}`);
        say(`🗑 ${s.name} moved to trash`, "info");
      }
    });
  }

  function restoreStudent(id) {
    const s = D.deleted.find(x => x.id === id); if (!s) return;
    if (D.students.find(x => x.mobile === s.mobile)) { say("Mobile already active", "error"); return; }
    const { deletedAt, ...rest } = s;
    upd(p => ({ ...p, students: [...p.students, rest], deleted: p.deleted.filter(x => x.id !== id) }));
    log(`Restored: ${s.name}`);
    say(`♻️ ${s.name} restored`);
  }

  function awardPts(sid) {
    const val = parseInt(pts[sid] || "0");
    if (!val || isNaN(val)) { say("Enter points", "warn"); return; }
    if (!activeCat) { say("Select a category first", "warn"); return; }
    const catName = D.categories.find(c => c.id === activeCat)?.name || "";
    upd(p => ({
      ...p,
      students: p.students.map(s => {
        if (s.id !== sid) return s;
        const cp = { ...(s.categoryPoints || {}) };
        cp[activeCat] = Math.max(0, (cp[activeCat] || 0) + val);
        const total = Math.max(0, s.points + val);
        const history = [...(s.history || []), { val, catId: activeCat, catName, total, ts: mkTs() }].slice(-50);
        return { ...s, points: total, categoryPoints: cp, history };
      }),
    }));
    const sn = D.students.find(x => x.id === sid)?.name || "";
    log(`${val > 0 ? "+" : ""}${val} [${catName}] → ${sn}`);
    setPts(p => ({ ...p, [sid]: "" }));
    say(`${val > 0 ? "+" : ""}${val} → ${sn} [${catName}]`);
  }

  function resetAll() {
    setConfirmAction({
      icon: "🔄",
      title: "Reset All Points?",
      message: `This will wipe every student's points, category scores and history, and hide the leaderboard. This cannot be undone.`,
      confirmLabel: "Yes, Reset Everything",
      confirmColor: "#e74c3c",
      onConfirm: () => {
        upd(p => ({ ...p, students: p.students.map(s => ({ ...s, points: 0, categoryPoints: {}, history: [] })), released: false }));
        log("All points reset");
        say("🔄 All points reset", "warn");
      }
    });
  }

  function resetOne(id) {
    const s = D.students.find(x => x.id === id); if (!s) return;
    setConfirmAction({
      icon: "↺",
      title: `Reset ${s.name}?`,
      message: `All points, category scores and history for "${s.name}" will be cleared. This cannot be undone.`,
      confirmLabel: "Yes, Reset Student",
      confirmColor: "#FF9F43",
      onConfirm: () => {
        upd(p => ({ ...p, students: p.students.map(x => x.id === id ? { ...x, points: 0, categoryPoints: {}, history: [] } : x) }));
        log(`Reset: ${s.name}`);
        say(`${s.name} reset`, "info");
      }
    });
  }

  /* ── categories ── */
  function addCat() {
    if (!nCatName.trim()) { say("Name required", "warn"); return; }
    if (D.categories.find(c => c.name.toLowerCase() === nCatName.toLowerCase())) { say("Category exists", "error"); return; }
    const nc = { id: uid(), name: nCatName.trim(), color: nCatColor, icon: nCatIcon };
    upd(p => ({ ...p, categories: [...p.categories, nc] }));
    log(`Category added: ${nc.name}`);
    setNCatName(""); setNCatColor("#6C63FF"); setNCatIcon("⭐");
    say(`"${nc.name}" added`);
  }

  function delCat(id) {
    if (D.categories.length <= 1) { say("Need at least 1 category", "error"); return; }
    const cat = D.categories.find(c => c.id === id);
    upd(p => ({
      ...p,
      categories: p.categories.filter(c => c.id !== id),
      students: p.students.map(s => { const cp = { ...(s.categoryPoints || {}) }; delete cp[id]; return { ...s, categoryPoints: cp }; }),
    }));
    if (activeCat === id) setActiveCat(D.categories.find(c => c.id !== id)?.id || null);
    log(`Category deleted: ${cat?.name}`);
    say("Category removed", "info");
  }

  /* ── board ── */
  function releaseBoard() {
    setConfirmAction({
      icon: "🚀",
      title: "Release Leaderboard?",
      message: `The leaderboard will become visible to all students immediately. ${releaseFilter !== "all" ? 'Only the ' + (D.categories.find(c => c.id === releaseFilter)?.name || 'selected') + ' category will be shown to students.' : 'All categories will be shown to students.'}`,
      confirmLabel: "Yes, Release Now",
      confirmColor: "#6C63FF",
      onConfirm: () => {
        upd(p => ({ ...p, released: true, releasedCats: releaseFilter }));
        setConfetti(true); setTimeout(() => setConfetti(false), 5500);
        log("Leaderboard released");
        say("🎉 Leaderboard is LIVE!");
      }
    });
  }

  /* ── SMS ── */
  function sendSms() {
    if (!smsBody.trim()) { say("Message body required", "error"); return; }
    const pool = smsTarget === "all" ? D.students : D.students.filter(s => s.mobile);
    if (!pool.length) { say("No recipients", "error"); return; }
    setShowSmsConfirm(true); setSmsPw(""); setSmsPwErr("");
  }

  function confirmSms() {
    if (smsPw !== SMS_CONFIRM_PW) { setSmsPwErr("Wrong confirmation password"); return; }
    const pool = smsTarget === "all" ? D.students : D.students.filter(s => s.mobile);
    const numbers = pool.map(s => s.mobile);
    const body = encodeURIComponent(smsBody);
    if (numbers.length === 1) {
      window.open(`sms:${numbers[0]}?body=${body}`, "_blank");
    } else {
      const txt = `To: ${numbers.join(", ")}\n\nMessage:\n${smsBody}`;
      navigator.clipboard.writeText(txt).then(() => say(`📋 ${numbers.length} numbers + message copied!`)).catch(() => say(`SMS ready for ${numbers.length} students`));
    }
    const rec = { id: uid(), body: smsBody, count: numbers.length, ts: mkTs() };
    upd(p => ({ ...p, smsSent: [rec, ...p.smsSent].slice(0, 50) }));
    log(`SMS sent to ${numbers.length} students`);
    setShowSmsConfirm(false); setSmsPw(""); setSmsBody("");
  }

  /* ── content ── */
  function handleResFile(e) {
    const file = e.target.files[0]; if (!file) return;
    if (file.size > 5 * 1024 * 1024) { say("File too large (max 5MB)", "error"); e.target.value = ""; return; }
    const reader = new FileReader();
    reader.onload = ev => setResFile({ name: file.name, dataUrl: ev.target.result, mime: file.type });
    reader.readAsDataURL(file); e.target.value = "";
  }

  function addResource() {
    if (!resTitle.trim()) { say("Title required", "error"); return; }
    if (resType === "link" && !resUrl.trim()) { say("URL required", "error"); return; }
    if (resType === "text" && !resText.trim()) { say("Content required", "error"); return; }
    if (resType === "file" && !resFile) { say("Choose a file", "error"); return; }
    const r = { id: uid(), type: resType, title: resTitle.trim(), url: resUrl.trim(), text: resText.trim(), file: resFile, published: true, addedAt: mkTs() };
    upd(p => ({ ...p, resources: [r, ...p.resources] }));
    log(`Resource added: "${r.title}"`);
    setResTitle(""); setResUrl(""); setResText(""); setResFile(null);
    say(`📁 "${r.title}" added`);
  }

  /* ── bulk import ── */
  function handleImport(e) {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const wb = XLSX.read(new Uint8Array(ev.target.result), { type: "array" });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 });
        if (!rows || rows.length < 2) { say("File empty", "error"); return; }
        const hdr = rows[0].map(h => String(h || "").toLowerCase().trim());
        const ni = hdr.findIndex(h => h.includes("name"));
        const mi = hdr.findIndex(h => h.includes("mobile") || h.includes("phone") || h.includes("mob"));
        if (ni === -1 || mi === -1) { say("Need Name & Mobile columns", "error"); return; }
        // Preview what will be added
        const toAdd = [];
        let skipped = 0;
        const existing = new Set(D.students.map(s => s.mobile));
        for (let i = 1; i < rows.length; i++) {
          const name = String(rows[i][ni] || "").trim();
          const mobile = String(rows[i][mi] || "").replace(/\D/g, "").trim();
          if (!name || !mobile) continue;
          if (existing.has(mobile)) { skipped++; continue; }
          toAdd.push({ name, mobile });
        }
        if (!toAdd.length) { say(`Nothing new to import (${skipped} already exist)`, "warn"); return; }
        // Show confirmation AFTER file read
        setConfirmAction({
          message: `Ready to import ${toAdd.length} new student${toAdd.length > 1 ? "s" : ""}${skipped ? ` (${skipped} duplicates skipped)` : ""}:\n${toAdd.slice(0,4).map(s => s.name).join(", ")}${toAdd.length > 4 ? ` …and ${toAdd.length - 4} more` : ""}.\n\nProceed with import?`,
          onConfirm: () => {
            const ns = [...D.students];
            toAdd.forEach(({ name, mobile }) => {
              ns.push({ id: uid(), name, mobile, points: 0, avatar: mkAva(name), categoryPoints: {}, color: AVC[ns.length % AVC.length], addedAt: mkTs(), history: [] });
            });
            upd(p => ({ ...p, students: ns }));
            setImpResult({ added: toAdd.length, skipped, total: toAdd.length + skipped });
            log(`Import: +${toAdd.length} students`);
            say(`✅ ${toAdd.length} added, ${skipped} skipped`);
          }
        });
      } catch { say("Could not read file", "error"); }
    };
    reader.readAsArrayBuffer(file); e.target.value = "";
  }

  /* ── bulk remove ── */
  function handleBulkRemove(e) {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const wb = XLSX.read(new Uint8Array(ev.target.result), { type: "array" });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 });
        if (!rows || rows.length < 2) { say("File empty", "error"); return; }
        const hdr = rows[0].map(h => String(h || "").toLowerCase().trim());
        const mi = hdr.findIndex(h => h.includes("mobile") || h.includes("phone") || h.includes("mob") || h.includes("id"));
        if (mi === -1) { say("Need Mobile column", "error"); return; }
        const targets = new Set();
        for (let i = 1; i < rows.length; i++) {
          const m = String(rows[i][mi] || "").replace(/\D/g, "").trim();
          if (m) targets.add(m);
        }
        const toRemove = D.students.filter(s => targets.has(s.mobile));
        if (!toRemove.length) { say("No matching students found", "warn"); return; }
        // Show confirmation AFTER file read, BEFORE actual removal
        setConfirmAction({
          message: `Found ${toRemove.length} student${toRemove.length > 1 ? "s" : ""} matching the file:\n${toRemove.slice(0,5).map(s => s.name).join(", ")}${toRemove.length > 5 ? ` …and ${toRemove.length - 5} more` : ""}.\n\nMove them all to Trash?`,
          onConfirm: () => {
            setGateAction({
              label: `bulk remove ${toRemove.length} student${toRemove.length > 1 ? "s" : ""} to trash`,
              onConfirm: () => {
                const toKeep = D.students.filter(s => !targets.has(s.mobile));
                upd(p => ({ ...p, students: toKeep, deleted: [...toRemove.map(s => ({ ...s, deletedAt: mkTs() })), ...p.deleted] }));
                setRemResult({ removed: toRemove.length, notFound: targets.size - toRemove.length });
                log(`Bulk remove: ${toRemove.length} students`);
                say(`🗑 ${toRemove.length} students moved to trash`, "warn");
              }
            });
          }
        });
      } catch { say("Could not read file", "error"); }
    };
    reader.readAsArrayBuffer(file); e.target.value = "";
  }

  /* ── bulk marks import ── */
  function handleBulkMarks(e) {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const wb = XLSX.read(new Uint8Array(ev.target.result), { type: "array" });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 });
        if (!rows || rows.length < 2) { say("File appears empty", "error"); return; }
        const rawHdr = rows[0].map(h => String(h || "").trim());
        const hdrLow = rawHdr.map(h => h.toLowerCase());

        // Find mobile column
        const mi = hdrLow.findIndex(h => h.includes("mobile") || h.includes("phone") || h.includes("mob") || h === "id");
        if (mi === -1) { say("Need a Mobile/Phone/ID column", "error"); return; }

        // Match each column to a dashboard category (exact or partial, case-insensitive)
        const colCatMap = {}; // colIndex -> category object
        rawHdr.forEach((h, i) => {
          if (i === mi) return;
          const hLow = h.toLowerCase().trim();
          const match = D.categories.find(c =>
            c.name.toLowerCase() === hLow ||
            c.name.toLowerCase().includes(hLow) ||
            hLow.includes(c.name.toLowerCase())
          );
          if (match) colCatMap[i] = match;
        });

        const matchedCols = Object.keys(colCatMap).length;
        if (matchedCols === 0) {
          say("No column headers match any dashboard category. Check category names.", "error");
          return;
        }

        // Detect duplicate mobiles in file
        const mobileCount = {};
        for (let i = 1; i < rows.length; i++) {
          const mob = String(rows[i][mi] || "").replace(/[^0-9]/g, "").trim();
          if (mob) mobileCount[mob] = (mobileCount[mob] || 0) + 1;
        }

        // Build preview rows: { student, newCategoryPoints, oldCategoryPoints, changes[] }
        const previewRows = [];
        let notFound = 0;
        const dupMobiles = [];

        for (let i = 1; i < rows.length; i++) {
          const row = rows[i];
          const mobile = String(row[mi] || "").replace(/[^0-9]/g, "").trim();
          if (!mobile) continue;
          if (mobileCount[mobile] > 1) { if (!dupMobiles.includes(mobile)) dupMobiles.push(mobile); continue; }
          const student = D.students.find(s => s.mobile === mobile);
          if (!student) { notFound++; continue; }

          const changes = [];
          Object.entries(colCatMap).forEach(([colIdx, cat]) => {
            const val = parseFloat(row[colIdx]);
            if (!isNaN(val) && val >= 0) {
              const oldVal = student.categoryPoints?.[cat.id] || 0;
              changes.push({ cat, oldVal, newVal: val, diff: val - oldVal });
            }
          });

          if (changes.length > 0) {
            previewRows.push({ student, changes });
          }
        }

        // Build matched column summary
        const matchedColNames = Object.values(colCatMap).map(c => c.name);
        setBulkMarksPreview({ previewRows, notFound, dupMobiles, matchedColNames, totalRows: rows.length - 1 });
        setBulkMarksResult(null);
        say(`📋 Preview ready — ${previewRows.length} students to update`);
      } catch (err) { say("Could not read file — check format", "error"); }
    };
    reader.readAsArrayBuffer(file); e.target.value = "";
  }

  function applyBulkMarks() {
    if (!bulkMarksPreview) return;
    const newStudents = D.students.map(s => ({ ...s, categoryPoints: { ...(s.categoryPoints || {}) } }));
    let updated = 0;
    bulkMarksPreview.previewRows.forEach(({ student, changes }) => {
      const idx = newStudents.findIndex(s => s.id === student.id);
      if (idx === -1) return;
      const cp = { ...(newStudents[idx].categoryPoints || {}) };
      let newTotal = newStudents[idx].points;
      const historyEntries = [];
      changes.forEach(({ cat, oldVal, newVal, diff }) => {
        cp[cat.id] = newVal;           // SET — not add
        newTotal += diff;
        historyEntries.push({ val: diff, catId: cat.id, catName: cat.name, total: 0, ts: mkTs() });
      });
      newTotal = Math.max(0, newTotal);
      const history = [...(newStudents[idx].history || []), ...historyEntries].slice(-50);
      newStudents[idx] = { ...newStudents[idx], points: newTotal, categoryPoints: cp, history };
      updated++;
    });
    upd(p => ({ ...p, students: newStudents }));
    setBulkMarksResult({ updated, notFound: bulkMarksPreview.notFound, dupMobiles: bulkMarksPreview.dupMobiles, matchedColNames: bulkMarksPreview.matchedColNames });
    setBulkMarksPreview(null);
    log(`Bulk marks applied: ${updated} students updated`);
    say(`✅ ${updated} students updated successfully`);
  }

  /* ── export ── */
  function exportXlsx() {
    const rows = [["Rank", "Name", "Mobile", "Total", ...D.categories.map(c => c.name)]];
    sorted.forEach((s, i) => rows.push([i + 1, s.name, s.mobile, s.points, ...D.categories.map(c => s.categoryPoints?.[c.id] || 0)]));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), "Leaderboard");
    // Duplicate detection: same mobile, different names
    const mobileMap = {};
    D.students.forEach(s => { if (!mobileMap[s.mobile]) mobileMap[s.mobile] = []; mobileMap[s.mobile].push(s.name); });
    const dupRows = [["Mobile", "Names (same number)", "Action Needed"]];
    Object.entries(mobileMap).forEach(([mob, names]) => { if (names.length > 1) dupRows.push([mob, names.join(" / "), "Investigate – duplicate mobile"]); });
    if (dupRows.length > 1) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dupRows), "⚠️ Duplicates");
      say("📊 Exported — duplicates sheet included!", "warn");
    } else {
      say("📊 Exported to Excel");
    }
    XLSX.writeFile(wb, `${D.campName}_Leaderboard.xlsx`);
    log("Exported leaderboard");
  }

  /* ─── STYLE HELPERS ─── */
  const card = (x = {}) => ({ background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.09)", borderRadius: 14, ...x });
  const btn = (x = {}) => ({ padding: "10px 18px", borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13, transition: "all .18s", ...x });
  const inp = (x = {}) => ({ padding: "11px 14px", borderRadius: 10, fontSize: 14, background: "rgba(255,255,255,.07)", border: "1px solid rgba(255,255,255,.14)", color: "#fff", outline: "none", ...x });

  /* ════════════════════════════════ RENDER ════════════════════════════════ */
  return (
    <div style={{ minHeight: "100vh", fontFamily: "'Segoe UI', Tahoma, sans-serif", background: "linear-gradient(140deg,#080818 0%,#16103a 45%,#0c1e3a 100%)", color: "#fff", position: "relative" }}>

      {/* BG blobs */}
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", overflow: "hidden", zIndex: 0 }}>
        {[["8%","4%",340,"rgba(108,99,255,.12)"],["65%","88%",280,"rgba(78,205,196,.10)"],["35%","70%",220,"rgba(255,107,107,.08)"],["80%","25%",190,"rgba(255,159,67,.07)"]].map(([t,l,sz,c],i)=>(
          <div key={i} style={{ position:"absolute", borderRadius:"50%", width:sz, height:sz, background:`radial-gradient(circle,${c},transparent)`, top:t, left:l, filter:"blur(55px)" }}/>
        ))}
      </div>

      <Confetti on={confetti}/>
      {toast && <Toast key={toast.k} msg={toast.msg} type={toast.type} done={() => setToast(null)}/>}

      {/* ══════ AUTH OVERLAY ══════ */}
      {view === "faculty" && authStep !== 2 && (
        <Modal onClose={() => { setView("board"); setAuthStep(0); setPw(""); setPwErr(""); }}>
          <div style={{ textAlign: "center", animation: shake ? "shk .45s ease" : "none" }}>
            <div style={{ width: 64, height: 64, borderRadius: 18, background: "linear-gradient(135deg,#6C63FF,#4ECDC4)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, margin: "0 auto 16px", boxShadow: "0 8px 24px rgba(108,99,255,.45)" }}>🔐</div>
            <div style={{ fontSize: 20, fontWeight: 900, marginBottom: 4 }}>Faculty Secure Login</div>
            <div style={{ color: "rgba(255,255,255,.4)", fontSize: 12, marginBottom: 24 }}>{authStep === 0 ? "Step 1 of 2 – Primary Password" : "Step 2 of 2 – Verify Identity"}</div>
            <div style={{ display: "flex", gap: 6, justifyContent: "center", marginBottom: 20 }}>
              {[0,1].map(i => <div key={i} style={{ height: 7, borderRadius: 4, transition: "all .3s", width: i <= authStep ? 28 : 8, background: i < authStep ? "#4ECDC4" : i === authStep ? "#6C63FF" : "rgba(255,255,255,.15)" }}/>)}
            </div>
            <div style={{ position: "relative", marginBottom: 8 }}>
              <input ref={pwInputRef} type={showPw ? "text" : "password"} placeholder={authStep === 0 ? "Primary password" : "Secondary password"}
                value={pw} onChange={e => { setPw(e.target.value); setPwErr(""); }} onKeyDown={e => e.key === "Enter" && handlePw()}
                disabled={Date.now() < lockoutUntil}
                style={{ ...inp({ width: "100%", boxSizing: "border-box", fontSize: 15, padding: "13px 44px 13px 16px", border: `2px solid ${pwErr ? "#e74c3c" : "rgba(108,99,255,.45)"}`, opacity: Date.now() < lockoutUntil ? 0.5 : 1 }) }} autoFocus/>
              <button onClick={() => setShowPw(p => !p)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,.4)", fontSize: 16 }}>{showPw ? "🙈" : "👁️"}</button>
            </div>
            {pwErr && <div style={{ color: "#e74c3c", fontSize: 12, textAlign: "left", marginBottom: 8, lineHeight: 1.5 }}>{pwErr}</div>}
            {loginAttempts > 0 && Date.now() < lockoutUntil === false && (
              <div style={{ display: "flex", gap: 4, marginBottom: 8 }}>
                {Array.from({ length: MAX_LOGIN_ATTEMPTS }).map((_, i) => (
                  <div key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i < loginAttempts ? "#e74c3c" : "rgba(255,255,255,.15)" }}/>
                ))}
              </div>
            )}
            <button onClick={handlePw} style={{ ...btn({ width: "100%", padding: 13, background: "linear-gradient(135deg,#6C63FF,#4ECDC4)", color: "#fff", fontSize: 14, marginTop: 10, borderRadius: 12, boxShadow: "0 4px 18px rgba(108,99,255,.4)" }) }}>
              {authStep === 0 ? "Verify & Continue →" : "Unlock Dashboard →"}
            </button>
          </div>
        </Modal>
      )}

      {/* Confirm Modal */}
      {gateAction && (
        <GateModal
          label={gateAction.label}
          gatePw={gatePw} setGatePw={setGatePw}
          gatePwErr={gatePwErr} setGatePwErr={setGatePwErr}
          onConfirm={() => { gateAction.onConfirm(); setGateAction(null); setGatePw(""); setGatePwErr(""); }}
          onCancel={() => { setGateAction(null); setGatePw(""); setGatePwErr(""); }}
        />
      )}
      {confirmAction && (
        <ConfirmModal
          icon={confirmAction.icon}
          title={confirmAction.title}
          message={confirmAction.message}
          confirmLabel={confirmAction.confirmLabel}
          confirmColor={confirmAction.confirmColor}
          onConfirm={() => { confirmAction.onConfirm(); setConfirmAction(null); }}
          onCancel={() => setConfirmAction(null)}
        />
      )}

      {/* SMS Confirm - kept for internal use */}
      {showSmsConfirm && (
        <Modal onClose={() => { setShowSmsConfirm(false); setSmsPw(""); setSmsPwErr(""); }}>
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <div style={{ fontSize: 46, marginBottom: 10 }}>📱</div>
            <div style={{ fontSize: 18, fontWeight: 900, marginBottom: 6 }}>Confirm Mass SMS</div>
            <div style={{ color: "rgba(255,255,255,.45)", fontSize: 13, lineHeight: 1.6 }}>
              Sending to <strong style={{ color: "#4ECDC4" }}>{(smsTarget === "all" ? D.students : D.students).length} students</strong>.<br/>Enter confirmation password to continue.
            </div>
          </div>
          <input type="password" placeholder="Confirmation password" value={smsPw}
            onChange={e => { setSmsPw(e.target.value); setSmsPwErr(""); }} onKeyDown={e => e.key === "Enter" && confirmSms()}
            style={{ ...inp({ width: "100%", boxSizing: "border-box", textAlign: "center", fontSize: 18, letterSpacing: 6, border: `2px solid ${smsPwErr ? "#e74c3c" : "rgba(108,99,255,.4)"}` }) }} autoFocus/>
          {smsPwErr && <div style={{ color: "#e74c3c", fontSize: 12, marginTop: 6 }}>{smsPwErr}</div>}
          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <button onClick={() => { setShowSmsConfirm(false); setSmsPw(""); setSmsPwErr(""); }} style={{ ...btn({ flex: 1, background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.08)", color: "rgba(255,255,255,.4)" }) }}>Cancel</button>
            <button onClick={confirmSms} style={{ ...btn({ flex: 1, background: "linear-gradient(135deg,#FF9F43,#FF6584)", color: "#fff" }) }}>✅ Send Now</button>
          </div>
          <div style={{ textAlign: "center", marginTop: 10, fontSize: 10, color: "rgba(255,255,255,.2)" }}>Confirmation PIN: 1234</div>
        </Modal>
      )}

      {/* Detail Modal */}
      {detail && (() => {
        const s = detail;
        const rank = sorted.findIndex(x => x.id === s.id) + 1;
        return (
          <Modal onClose={() => setDetail(null)}>
            <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 20 }}>
              <div style={{ width: 56, height: 56, borderRadius: "50%", background: `linear-gradient(135deg,${s.color},${s.color}88)`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 18, border: `3px solid ${s.color}55` }}>{s.avatar}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 900, fontSize: 18 }}>{s.name}</div>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,.38)" }}>📱 {s.mobile} · Rank #{rank}</div>
                <div style={{ fontSize: 10, color: "rgba(255,255,255,.24)" }}>Added {s.addedAt}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 30, fontWeight: 900, color: s.color }}>
                  {D.releasedCats === "all" ? s.points : (s.categoryPoints?.[D.releasedCats] || 0)}
                </div>
                <div style={{ fontSize: 10, color: "rgba(255,255,255,.3)" }}>
                  {D.releasedCats === "all" ? "total pts" : (D.categories.find(c => c.id === D.releasedCats)?.name || "") + " pts"}
                </div>
              </div>
            </div>
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 10, letterSpacing: 2, color: "rgba(255,255,255,.28)", textTransform: "uppercase", marginBottom: 10 }}>Category Breakdown</div>
              {D.categories.filter(cat => D.releasedCats === "all" || D.releasedCats === cat.id).map(cat => {
                const p = s.categoryPoints?.[cat.id] || 0;
                return (
                  <div key={cat.id} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                    <span style={{ fontSize: 14 }}>{cat.icon || "📌"}</span>
                    <span style={{ fontSize: 12, flex: 1, color: "rgba(255,255,255,.7)" }}>{cat.name}</span>
                    <div style={{ width: 110, height: 6, borderRadius: 3, background: "rgba(255,255,255,.07)", overflow: "hidden" }}>
                      <div style={{ height: "100%", borderRadius: 3, width: `${p / ((D.releasedCats === "all" ? s.points : (s.categoryPoints?.[D.releasedCats] || 0)) || 1) * 100}%`, background: cat.color }}/>
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: cat.color, minWidth: 28, textAlign: "right" }}>{p}</span>
                  </div>
                );
              })}
            </div>
            {(() => {
              const filteredHistory = [...(s.history || [])].reverse().filter(h =>
                D.releasedCats === "all" || h.catId === D.releasedCats
              ).slice(0, 15);
              return filteredHistory.length > 0 ? (
                <div>
                  <div style={{ fontSize: 10, letterSpacing: 2, color: "rgba(255,255,255,.28)", textTransform: "uppercase", marginBottom: 10 }}>Recent Activity</div>
                  <div style={{ maxHeight: 160, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
                    {filteredHistory.map((h, i) => (
                      <div key={i} style={{ display: "flex", gap: 10, padding: "6px 10px", borderRadius: 8, background: "rgba(255,255,255,.04)", fontSize: 11 }}>
                        <span style={{ color: h.val > 0 ? "#4ECDC4" : "#FF6B6B", fontWeight: 900, minWidth: 38 }}>{h.val > 0 ? "+" : ""}{h.val}</span>
                        <span style={{ color: D.categories.find(c => c.id === h.catId)?.color || "#fff", fontWeight: 600 }}>{h.catName}</span>
                        <span style={{ color: "rgba(255,255,255,.26)", marginLeft: "auto" }}>{h.ts}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null;
            })()}
            <button onClick={() => setDetail(null)} style={{ ...btn({ width: "100%", padding: 11, background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)", color: "rgba(255,255,255,.4)", marginTop: 18 }) }}>Close</button>
          </Modal>
        );
      })()}

      {/* ══════ HEADER ══════ */}
      <div style={{ padding: isMobile ? "10px 14px" : "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid rgba(255,255,255,.07)", backdropFilter: "blur(16px)", position: "sticky", top: 0, zIndex: 200, background: "rgba(8,8,24,.9)", flexWrap: "wrap", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {/* Logo only — clean, no repeated text */}
          <div style={{ background: "linear-gradient(135deg,rgba(108,99,255,.2),rgba(78,205,196,.15))", border: "1px solid rgba(108,99,255,.45)", borderRadius: 12, padding: "5px", display: "flex", alignItems: "center", boxShadow: "0 0 16px rgba(108,99,255,.2)" }}>
            <img src={NEW_LOGO} alt="ISC" style={{ height: isMobile ? 36 : 42, borderRadius: 8, background: "#fff", padding: "2px 5px", objectFit: "contain", flexShrink: 0 }}/>
          </div>
          {/* Edit camp name — faculty only, compact */}
          {authStep === 2 && (
            editCamp ? (
              <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
                <input value={tmpCamp} onChange={e => setTmpCamp(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") { upd({ campName: tmpCamp.trim() || D.campName }); log(`Camp renamed: "${tmpCamp}"`); setEditCamp(false); } if (e.key === "Escape") setEditCamp(false); }}
                  style={{ ...inp({ fontSize: 13, padding: "4px 9px", width: 140 }) }} autoFocus/>
                <button onClick={() => { upd({ campName: tmpCamp.trim() || D.campName }); setEditCamp(false); }} style={{ ...btn({ background: "rgba(78,205,196,.2)", color: "#4ECDC4", padding: "4px 10px", fontSize: 12 }) }}>✓</button>
                <button onClick={() => setEditCamp(false)} style={{ ...btn({ background: "rgba(255,107,107,.15)", color: "#FF6B6B", padding: "4px 10px", fontSize: 12 }) }}>✕</button>
              </div>
            ) : (
              <button onClick={() => { setTmpCamp(D.campName); setEditCamp(true); }}
                style={{ ...btn({ background: "rgba(255,255,255,.06)", color: "rgba(255,255,255,.4)", padding: "5px 10px", fontSize: 11, border: "1px solid rgba(255,255,255,.1)", borderRadius: 8 }) }}>
                ✏️ Rename Camp
              </button>
            )
          )}
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {D.released && <div style={{ padding: "5px 12px", borderRadius: 20, background: "rgba(0,210,211,.12)", border: "1px solid rgba(0,210,211,.3)", color: "#00D2D3", fontSize: 11, fontWeight: 700, animation: "pulse 2s ease infinite" }}>🟢 LIVE</div>}
          {authStep === 2
            ? <button onClick={logout} style={{ ...btn({ background: "rgba(255,107,107,.12)", border: "1px solid rgba(255,107,107,.3)", color: "#FF6B6B" }) }}>🔒 Logout</button>
            : <button onClick={() => setView("faculty")} style={{ ...btn({ background: "rgba(108,99,255,.12)", border: "1px solid rgba(108,99,255,.3)", color: "#A29BFE" }) }}>🔐 Faculty Login</button>
          }
        </div>
      </div>

      {/* Announcement bar */}
      {D.announcement && <div style={{ background: "linear-gradient(135deg,rgba(255,159,67,.2),rgba(255,107,107,.14))", borderBottom: "1px solid rgba(255,159,67,.28)", padding: "10px 24px", textAlign: "center", fontSize: 13, color: "#FF9F43", fontWeight: 600 }}>📢 {D.announcement}</div>}

      <div style={{ maxWidth: 1080, margin: "0 auto", padding: isMobile ? "14px 10px" : "22px 16px", position: "relative", zIndex: 1 }}>

        {/* ══════════ STUDENT BOARD VIEW ══════════ */}
        {view === "board" && (
          <div>

            {/* ══ HERO BRAND SECTION ══ */}
            <div style={{ textAlign: "center", marginBottom: 28, padding: isMobile ? "28px 14px" : "44px 24px", background: "linear-gradient(135deg,rgba(108,99,255,.18) 0%,rgba(255,107,107,.1) 40%,rgba(78,205,196,.14) 100%)", border: "1px solid rgba(108,99,255,.28)", borderRadius: 28, position: "relative", overflow: "hidden" }}>

              {/* animated background blobs */}
              <div style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
                <div style={{ position: "absolute", width: 360, height: 360, borderRadius: "50%", background: "radial-gradient(circle,rgba(108,99,255,.18),transparent)", top: "-120px", right: "-80px", animation: "heroPulse 5s ease-in-out infinite" }}/>
                <div style={{ position: "absolute", width: 280, height: 280, borderRadius: "50%", background: "radial-gradient(circle,rgba(78,205,196,.14),transparent)", bottom: "-80px", left: "-60px", animation: "heroPulse 6s ease-in-out infinite 1s" }}/>
                <div style={{ position: "absolute", width: 200, height: 200, borderRadius: "50%", background: "radial-gradient(circle,rgba(255,107,107,.1),transparent)", top: "40%", left: "40%", animation: "heroPulse 4s ease-in-out infinite 2s" }}/>
                {/* sparkle rings */}
                <div style={{ position: "absolute", inset: 20, borderRadius: 24, border: "1px solid rgba(108,99,255,.12)", animation: "ringPulse 3s ease-in-out infinite" }}/>
                <div style={{ position: "absolute", inset: 40, borderRadius: 20, border: "1px solid rgba(78,205,196,.08)", animation: "ringPulse 3s ease-in-out infinite .5s" }}/>
              </div>

              <div style={{ position: "relative" }}>
                {/* Logo badge */}
                <div style={{ display: "inline-flex", alignItems: "center", gap: 14, background: "rgba(255,255,255,.08)", border: "1px solid rgba(255,255,255,.15)", borderRadius: 20, padding: isMobile ? "8px 14px 8px 8px" : "10px 22px 10px 10px", marginBottom: 22, backdropFilter: "blur(12px)", boxShadow: "0 0 32px rgba(108,99,255,.25), inset 0 1px 0 rgba(255,255,255,.12)", animation: "badgeFloat 4s ease-in-out infinite" }}>
                  <img src={NEW_LOGO} alt="ISC" style={{ height: isMobile ? 46 : 58, borderRadius: 12, background: "#fff", padding: "3px 8px", objectFit: "contain", boxShadow: "0 4px 16px rgba(0,0,0,.35)" }}/>
                  <div style={{ textAlign: "left" }}>
                    <div style={{ fontSize: isMobile ? 9 : 10, letterSpacing: 3, color: "#A29BFE", textTransform: "uppercase", marginBottom: 3, fontWeight: 900 }}>✦ International Skills Club ✦</div>
                    <div style={{ fontSize: isMobile ? 13 : 16, fontWeight: 900, color: "#fff", letterSpacing: -0.5 }}>Official Achievement Board</div>
                  </div>
                </div>

                {/* Camp name */}
                <div style={{ fontSize: 10, letterSpacing: 5, color: "rgba(255,255,255,.4)", textTransform: "uppercase", marginBottom: 8 }}>Welcome to</div>
                <div style={{ fontSize: isMobile ? 30 : 46, fontWeight: 900, background: "linear-gradient(135deg,#FFD700 0%,#FF6B6B 40%,#A29BFE 75%,#4ECDC4 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", letterSpacing: isMobile ? -1 : -2, marginBottom: 10, lineHeight: 1.1, animation: "shimmer 4s linear infinite", backgroundSize: "200% auto" }}>{D.campName}</div>
                <div style={{ color: "rgba(255,255,255,.45)", fontSize: isMobile ? 13 : 15, marginBottom: 24, letterSpacing: 0.5 }}>Track your progress · Celebrate your wins 🚀</div>

                {/* Category pills — glowing, animated */}
                {D.categories.length > 0 && (
                  <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
                    {D.categories.map((cat, ci) => (
                      <div key={cat.id} style={{ padding: isMobile ? "5px 12px" : "7px 16px", borderRadius: 22, background: `${cat.color}20`, border: `1px solid ${cat.color}66`, color: cat.color, fontSize: isMobile ? 11 : 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 5, boxShadow: `0 0 12px ${cat.color}33`, animation: `catPop .5s ease ${ci * 0.08}s both` }}>
                        <span style={{ fontSize: isMobile ? 13 : 15 }}>{cat.icon || "📌"}</span>{cat.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Resources */}
            {D.resources.filter(r => r.published).length > 0 && (
              <div style={{ ...card({ padding: 18, marginBottom: 22, background: "rgba(84,160,255,.07)", border: "1px solid rgba(84,160,255,.22)" }) }}>
                <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 20 }}>📁</span> Resources & Content
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                  {D.resources.filter(r => r.published).map(r => (
                    <div key={r.id} style={{ ...card({ padding: "12px 16px", borderRadius: 10 }), display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ fontSize: 22, flexShrink: 0 }}>{r.type === "link" ? "🔗" : r.type === "file" ? "📄" : "📝"}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{r.title}</div>
                        {r.type === "text" && <div style={{ fontSize: 12, color: "rgba(255,255,255,.5)", marginTop: 3, whiteSpace: "pre-wrap" }}>{r.text}</div>}
                        {r.type === "link" && <a href={r.url} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: "#54A0FF" }}>{r.url}</a>}
                        {r.type === "file" && r.file && <a href={r.file.dataUrl} download={r.file.name} style={{ fontSize: 11, color: "#FF9F43" }}>⬇ Download {r.file.name}</a>}
                        <div style={{ fontSize: 10, color: "rgba(255,255,255,.22)", marginTop: 2 }}>Added {r.addedAt}</div>
                      </div>
                      {r.type === "link" && <a href={r.url} target="_blank" rel="noreferrer" style={{ ...btn({ background: "rgba(84,160,255,.14)", border: "1px solid rgba(84,160,255,.28)", color: "#54A0FF", textDecoration: "none", fontSize: 11, padding: "6px 12px" }) }}>Open →</a>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!D.released ? (
              <div style={{ ...card({ padding: "60px 20px", textAlign: "center", borderRadius: 24 }) }}>
                <div style={{ fontSize: 80, marginBottom: 20, display: "inline-block", animation: "floatY 3s ease-in-out infinite" }}>🔒</div>
                <div style={{ fontSize: 26, fontWeight: 900, marginBottom: 10 }}>Results Not Published Yet</div>
                <div style={{ color: "rgba(255,255,255,.4)", fontSize: 14, maxWidth: 360, margin: "0 auto 24px", lineHeight: 1.7 }}>Your faculty will release the leaderboard soon. Keep working hard and give your best!</div>
                <div style={{ color: "rgba(255,255,255,.28)", fontSize: 12 }}>Check the hero section above for category details ✨</div>
              </div>
            ) : (
              <div>
                <div style={{ marginBottom: 20 }}>
                  <input placeholder="🔍  Search by name or mobile ID…" value={q} onChange={e => setQ(e.target.value)}
                    style={{ ...inp({ width: "100%", boxSizing: "border-box", padding: "13px 18px", fontSize: 15, borderRadius: 14, border: "1px solid rgba(108,99,255,.3)" }) }}/>
                </div>

                {/* Podium – only when ≥3 students with points > 0, not searching */}
                {(() => {
                  const vis = sorted.filter(filter);
                  const withPts = vis.filter(s => s.points > 0);
                  if (withPts.length < 3 || q) return null;
                  // Build rank groups from students with points only
                  const rankGroups = [];
                  let currentRank = 1;
                  let i = 0;
                  while (i < withPts.length && currentRank <= 3) {
                    const score = withPts[i].points;
                    const group = [];
                    while (i < withPts.length && withPts[i].points === score) { group.push(withPts[i]); i++; }
                    rankGroups.push({ rank: currentRank, score, members: group });
                    currentRank += group.length;
                  }
                  const podiumSlots = rankGroups.filter(g => g.rank <= 3);
                  return (
                    <div style={{ marginBottom: 40 }}>
                      <div style={{ textAlign: "center", marginBottom: 22 }}>
                        <div style={{ fontSize: 28, fontWeight: 900, background: "linear-gradient(135deg,#FFD700,#FF6584,#6C63FF)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>🏆 Champions</div>
                      </div>
                      <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-end", gap: isMobile ? 10 : 20, flexWrap: "wrap" }}>
                        {podiumSlots.map(({ rank, score, members }) => {
                          const ri = rank - 1;
                          const ht = [200, 155, 125][ri] || 110;
                          return (
                            <div key={rank} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                              <div style={{ fontSize: 24, fontWeight: 900, color: RC[ri], marginBottom: 2 }}>{MEDALS[ri]}</div>
                              <div style={{ fontSize: 10, color: RC[ri], fontWeight: 700, letterSpacing: 1 }}>#{rank}{members.length > 1 ? ` · ${members.length} tied` : ""}</div>
                              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
                                {members.map((s, mi) => (
                                  <div key={s.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5, animation: `podUp .8s ease ${mi*.1}s both`, cursor: "pointer" }} onClick={() => setDetail(s)}>
                                    <div style={{ width: members.length > 1 ? 48 : 60, height: members.length > 1 ? 48 : 60, borderRadius: "50%", background: `linear-gradient(135deg,${s.color},${s.color}88)`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: members.length > 1 ? 12 : 16, boxShadow: `0 0 20px ${RG[ri]}, 0 0 0 3px ${RC[ri]}44`, border: `3px solid ${RC[ri]}` }}>{s.avatar}</div>
                                    <div style={{ fontWeight: 800, fontSize: 12, textAlign: "center", maxWidth: 80, color: "#fff" }}>{s.name}</div>
                                    <div style={{ fontSize: 9, color: "rgba(255,255,255,.35)", textAlign: "center" }}>ID: {s.mobile}</div>
                                  </div>
                                ))}
                              </div>
                              <div style={{ background: `linear-gradient(180deg,${RC[ri]}22,rgba(255,255,255,.04))`, border: `2px solid ${RC[ri]}`, borderRadius: "10px 10px 0 0", width: members.length > 1 ? Math.min(members.length * 80, 240) : 90, height: ht, display: "flex", alignItems: "flex-start", justifyContent: "center", paddingTop: 12 }}>
                                <span style={{ fontWeight: 900, fontSize: 22, color: RC[ri], textShadow: `0 0 20px ${RC[ri]}` }}>{D.releasedCats === "all" ? (anim[members[0].id] ?? score) : (members[0].categoryPoints?.[D.releasedCats] || 0)}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Full list */}
                {(() => {
                  const vis2 = sorted.filter(filter);
                  const rankOf = {};
                  let r2 = 1;
                  let j2 = 0;
                  while (j2 < vis2.length) {
                    const sc = vis2[j2].points;
                    const grp = [];
                    while (j2 < vis2.length && vis2[j2].points === sc) { grp.push(vis2[j2].id); j2++; }
                    grp.forEach(id => { rankOf[id] = r2; });
                    r2 += grp.length;
                  }
                  return (
                    <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                      {vis2.map((s, idx) => {
                        const trueRank = rankOf[s.id];
                        const ri = Math.min(trueRank - 1, 2);
                        const isTop3 = trueRank <= 3;
                        const visibleCatIds = D.releasedCats === "all" ? D.categories.map(c => c.id) : [D.releasedCats];
                        const topE = Object.entries(s.categoryPoints || {}).filter(([cid]) => visibleCatIds.includes(cid)).sort((a, b) => b[1] - a[1])[0];
                        const topC = topE ? D.categories.find(c => c.id === topE[0]) : null;
                        return (
                          <div key={s.id} onClick={() => setDetail(s)} style={{ ...card({ padding: "14px 18px", border: `1px solid ${isTop3 ? RC[ri] + "44" : "rgba(255,255,255,.07)"}`, boxShadow: isTop3 ? `0 4px 16px ${RG[ri]}` : "none", background: isTop3 ? "rgba(255,255,255,.06)" : "rgba(255,255,255,.03)" }), display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", cursor: "pointer", animation: `slR .5s ease ${Math.min(idx, 10) * 0.04}s both`, transition: "transform .18s" }}>
                            <div style={{ width: 34, height: 34, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", background: isTop3 ? `linear-gradient(135deg,${RC[ri]},${RC[ri]}88)` : "rgba(255,255,255,.08)", fontWeight: 900, fontSize: isTop3 ? 17 : 13, flexShrink: 0 }}>{isTop3 ? MEDALS[ri] : `#${trueRank}`}</div>
                            <div style={{ width: 42, height: 42, borderRadius: "50%", flexShrink: 0, background: `linear-gradient(135deg,${s.color},${s.color}88)`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 13, border: `2px solid ${s.color}44` }}>{s.avatar}</div>
                            <div style={{ flex: 1, minWidth: 100 }}>
                              <div style={{ fontWeight: 800, fontSize: 14 }}>{s.name}</div>
                              <div style={{ fontSize: 10, color: "rgba(255,255,255,.28)", marginBottom: 5 }}>ID: {s.mobile}</div>
                              <div style={{ height: 4, borderRadius: 2, background: "rgba(255,255,255,.07)", overflow: "hidden", maxWidth: isMobile ? "100%" : 180 }}>
                                <div style={{ height: "100%", borderRadius: 2, width: `${(D.releasedCats === "all" ? (anim[s.id] ?? 0) : (s.categoryPoints?.[D.releasedCats] || 0)) / maxPts * 100}%`, background: `linear-gradient(90deg,${s.color},${s.color}bb)`, transition: "width .1s" }}/>
                              </div>
                              {topC && <div style={{ marginTop: 4, fontSize: 10, color: "rgba(255,255,255,.28)" }}>{topC.icon} <span style={{ color: topC.color, fontWeight: 700 }}>{topC.name}</span> is leading</div>}
                            </div>
                            <div style={{ display: "flex", gap: 4, flexWrap: "wrap", maxWidth: 230 }}>
                              {D.categories.filter(c => (D.releasedCats === "all" || D.releasedCats === c.id) && (s.categoryPoints?.[c.id] || 0) > 0).map(c => (
                                <span key={c.id} style={{ padding: "2px 8px", borderRadius: 20, fontSize: 10, fontWeight: 700, background: `${c.color}22`, color: c.color, border: `1px solid ${c.color}33` }}>{c.icon} {c.name}: {s.categoryPoints[c.id]}</span>
                              ))}
                            </div>
                            <div style={{ textAlign: "right", flexShrink: 0 }}>
                              <div style={{ fontSize: 24, fontWeight: 900, color: isTop3 ? RC[ri] : "#fff", textShadow: isTop3 ? `0 0 16px ${RC[ri]}` : "none" }}>{D.releasedCats === "all" ? (anim[s.id] ?? s.points) : (s.categoryPoints?.[D.releasedCats] || 0)}</div>
                              <div style={{ color: "rgba(255,255,255,.3)", fontSize: 10 }}>points</div>
                            </div>
                          </div>
                        );
                      })}
                      {vis2.length === 0 && (
                        <div style={{ textAlign: "center", padding: 40, color: "rgba(255,255,255,.25)" }}>{q ? `No results for "${q}"` : "No students on the board yet."}</div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {/* ══════════ FACULTY VIEW ══════════ */}
        {view === "faculty" && authStep === 2 && (
          <div>
            {/* Stats grid */}
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(2,1fr)" : "repeat(auto-fit,minmax(130px,1fr))", gap: 8, marginBottom: 18 }}>
              {[["👥","Students",D.students.length,"#6C63FF"],["🏆","Top Score",Math.max(...D.students.map(s=>s.points),0),"#FFD700"],["📊","Avg Score",D.students.length?Math.round(D.students.reduce((a,s)=>a+s.points,0)/D.students.length):0,"#4ECDC4"],["📁","Resources",D.resources.length,"#FF9F43"],["🗑️","Trash",D.deleted.length,"#FF6B6B"]].map(([icon,label,val,color])=>(
                <div key={label} style={{ ...card({ padding: "13px 14px", textAlign: "center" }) }}>
                  <div style={{ fontSize: 20, marginBottom: 4 }}>{icon}</div>
                  <div style={{ fontSize: 19, fontWeight: 900, color }}>{val}</div>
                  <div style={{ fontSize: 10, color: "rgba(255,255,255,.32)", marginTop: 2 }}>{label}</div>
                </div>
              ))}
            </div>

            {/* Control bar */}
            <div style={{ ...card({ padding: "12px 14px", marginBottom: 18, background: "linear-gradient(135deg,rgba(108,99,255,.12),rgba(78,205,196,.07))", border: "1px solid rgba(108,99,255,.28)" }), display: "flex", alignItems: isMobile ? "flex-start" : "center", justifyContent: "space-between", flexWrap: "wrap", gap: 9, flexDirection: isMobile ? "column" : "row" }}>
              <div style={{ fontSize: 14, fontWeight: 900 }}>🎓 Control Panel</div>
              <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                <button onClick={exportXlsx} style={{ ...btn({ background: "rgba(84,160,255,.14)", border: "1px solid rgba(84,160,255,.28)", color: "#54A0FF" }) }}>📊 Export</button>
                <button onClick={resetAll} style={{ ...btn({ background: "rgba(255,107,107,.12)", border: "1px solid rgba(255,107,107,.28)", color: "#FF6B6B" }) }}>🔄 Reset All</button>
                {/* Category filter for release */}
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 11, color: "rgba(255,255,255,.4)", fontWeight: 700, whiteSpace: "nowrap" }}>Publish:</span>
                  <select value={releaseFilter} onChange={e => setReleaseFilter(e.target.value)}
                    style={{ padding: "7px 10px", borderRadius: 8, background: "rgba(255,255,255,.08)", border: "1px solid rgba(255,255,255,.18)", color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer", outline: "none" }}>
                    <option value="all" style={{ background: "#1a1040" }}>All Categories</option>
                    {D.categories.map(cat => <option key={cat.id} value={cat.id} style={{ background: "#1a1040" }}>{cat.icon} {cat.name}</option>)}
                  </select>
                </div>
                {D.released
                  ? <button onClick={() => setConfirmAction({
                      icon: "🙈",
                      title: "Hide Leaderboard?",
                      message: "Students will no longer be able to see the rankings. You can re-release it at any time.",
                      confirmLabel: "Yes, Hide Board",
                      confirmColor: "#FF9F43",
                      onConfirm: () => { upd({ released: false }); log("Board hidden"); say("Board hidden", "info"); }
                    })} style={{ ...btn({ background: "rgba(255,159,67,.12)", border: "1px solid rgba(255,159,67,.28)", color: "#FF9F43" }) }}>🙈 Hide Board</button>
                  : <button onClick={releaseBoard} style={{ ...btn({ background: "linear-gradient(135deg,#6C63FF,#4ECDC4)", color: "#fff", boxShadow: "0 4px 14px rgba(108,99,255,.4)", padding: "10px 20px" }) }}>🚀 Release Board</button>
                }
              </div>
            </div>

            {/* Tabs */}
            <div style={{ display: "flex", gap: 2, marginBottom: 18, borderBottom: "1px solid rgba(255,255,255,.07)", overflowX: "auto", overflowY: "hidden", flexWrap: isMobile ? "nowrap" : "wrap", WebkitOverflowScrolling: "touch", paddingBottom: 1 }}>
              {[["manage","👥 Students"],["categories","🏷️ Categories"],["content","📁 Content Hub"],["import","📥 Import/Remove"],["bulkmarks","📋 Bulk Marks"],["analytics","📈 Analytics"],["announce","📢 Announce"],["trash",`🗑️ Trash${D.deleted.length ? ` (${D.deleted.length})` : ""}`],["log","🗒️ Log"]].map(([t, label]) => (
                <button key={t} onClick={() => setTab(t)} style={{ padding: isMobile ? "8px 10px" : "8px 13px", borderRadius: "7px 7px 0 0", border: "none", cursor: "pointer", fontWeight: 700, fontSize: isMobile ? 11 : 12, background: tab === t ? "rgba(108,99,255,.18)" : "transparent", color: tab === t ? "#A29BFE" : "rgba(255,255,255,.32)", borderBottom: tab === t ? "2px solid #6C63FF" : "2px solid transparent", whiteSpace: "nowrap" }}>
                  {label}
                </button>
              ))}
            </div>

            {/* ── MANAGE ── */}
            {tab === "manage" && (
              <div>
                {/* Category selector – highlighted */}
                <div style={{ ...card({ padding: 16, marginBottom: 16, background: "rgba(108,99,255,.08)", border: "1px solid rgba(108,99,255,.25)", borderRadius: 14 }) }}>
                  <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 2, color: "rgba(255,255,255,.4)", textTransform: "uppercase", marginBottom: 10 }}>📌 Award Points Under Category</div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {D.categories.map(cat => (
                      <button key={cat.id} onClick={() => setActiveCat(cat.id)} style={{ padding: "9px 16px", borderRadius: 22, cursor: "pointer", fontWeight: 700, fontSize: 13, transition: "all .2s", border: `2px solid ${activeCat === cat.id ? cat.color : "rgba(255,255,255,.1)"}`, background: activeCat === cat.id ? `${cat.color}28` : "transparent", color: activeCat === cat.id ? cat.color : "rgba(255,255,255,.4)", boxShadow: activeCat === cat.id ? `0 4px 14px ${cat.color}44` : "none", display: "flex", alignItems: "center", gap: 6 }}>
                        <span>{cat.icon || "📌"}</span>{cat.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ marginBottom: 12 }}>
                  <input placeholder="🔍  Search by name or mobile…" value={q} onChange={e => setQ(e.target.value)} style={{ ...inp({ width: "100%", boxSizing: "border-box", borderRadius: 12 }) }}/>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 7, marginBottom: 18 }}>
                  {sorted.filter(filter).map((s, idx) => (
                    <div key={s.id} style={{ ...card({ padding: "11px 14px" }), display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                      <div style={{ fontWeight: 700, color: "rgba(255,255,255,.2)", fontSize: 11, width: 20, flexShrink: 0 }}>{idx+1}</div>
                      <div style={{ width: 38, height: 38, borderRadius: "50%", flexShrink: 0, background: `linear-gradient(135deg,${s.color},${s.color}88)`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 12, border: `2px solid ${s.color}44` }}>{s.avatar}</div>
                      <div style={{ flex: 1, minWidth: 90 }}>
                        <div style={{ fontWeight: 800, fontSize: 13 }}>{s.name}</div>
                        <div style={{ fontSize: 10, color: "rgba(255,255,255,.28)" }}>📱 {s.mobile}</div>
                        <div style={{ display: "flex", gap: 3, flexWrap: "wrap", marginTop: 3 }}>
                          {D.categories.filter(c => (s.categoryPoints?.[c.id] || 0) > 0).map(c => (
                            <span key={c.id} style={{ fontSize: 9, padding: "1px 6px", borderRadius: 9, background: `${c.color}22`, color: c.color, fontWeight: 700 }}>{c.icon} {c.name}: {s.categoryPoints[c.id]}</span>
                          ))}
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <div style={{ display: "flex", alignItems: "center", border: "1px solid rgba(255,255,255,.1)", borderRadius: 8, overflow: "hidden" }}>
                          <button onClick={() => {
                            const p = Math.abs(parseInt(pts[s.id] || "10"));
                            const catId = activeCat || D.categories[0]?.id;
                            const catName = D.categories.find(c => c.id === catId)?.name || "";
                            upd(prev => ({ ...prev, students: prev.students.map(x => { if (x.id !== s.id) return x; const cp = { ...(x.categoryPoints || {}) }; cp[catId] = Math.max(0, (cp[catId] || 0) - p); const total = Math.max(0, x.points - p); const history = [...(x.history || []), { val: -p, catId, catName, total, ts: mkTs() }].slice(-50); return { ...x, points: total, categoryPoints: cp, history }; }) }));
                            log(`-${p} [${catName}] → ${s.name}`); say(`-${p} → ${s.name}`, "info");
                          }} style={{ padding: "7px 10px", background: "rgba(255,107,107,.18)", border: "none", color: "#FF6B6B", fontWeight: 900, fontSize: 14, cursor: "pointer" }}>−</button>
                          <input type="number" placeholder="pts" value={pts[s.id] || ""} onChange={e => setPts(p => ({ ...p, [s.id]: e.target.value }))} onKeyDown={e => e.key === "Enter" && awardPts(s.id)}
                            style={{ width: 46, padding: "7px 4px", background: "rgba(255,255,255,.04)", border: "none", color: "#fff", textAlign: "center", fontSize: 12, fontWeight: 700, outline: "none" }}/>
                          <button onClick={() => awardPts(s.id)} style={{ padding: "7px 10px", background: "rgba(78,205,196,.18)", border: "none", color: "#4ECDC4", fontWeight: 900, fontSize: 14, cursor: "pointer" }}>+</button>
                        </div>
                        <div style={{ fontSize: isMobile ? 15 : 17, fontWeight: 900, minWidth: 36, textAlign: "center", color: s.color }}>{s.points}</div>
                        <button onClick={() => setDetail(s)} style={{ width: 25, height: 25, borderRadius: 6, border: "1px solid rgba(84,160,255,.3)", background: "rgba(84,160,255,.1)", color: "#54A0FF", cursor: "pointer", fontSize: 11 }}>📋</button>
                        <button onClick={() => resetOne(s.id)} style={{ width: 25, height: 25, borderRadius: 6, border: "1px solid rgba(255,159,67,.3)", background: "rgba(255,159,67,.1)", color: "#FF9F43", cursor: "pointer", fontSize: 11 }}>↺</button>
                        <button onClick={() => setGateAction({ label: `remove ${s.name} to trash`, onConfirm: () => delStudent(s.id) })} style={{ width: 25, height: 25, borderRadius: 6, border: "1px solid rgba(255,107,107,.25)", background: "rgba(255,107,107,.08)", color: "#FF6B6B", cursor: "pointer", fontSize: 11 }}>✕</button>
                      </div>
                    </div>
                  ))}
                  {sorted.filter(filter).length === 0 && <div style={{ textAlign: "center", padding: 24, color: "rgba(255,255,255,.24)" }}>{q ? `No results for "${q}"` : "No students. Add below or import."}</div>}
                </div>

                <div style={{ ...card({ padding: 18, border: "2px dashed rgba(255,255,255,.1)" }) }}>
                  <div style={{ fontSize: 10, color: "rgba(255,255,255,.28)", marginBottom: 11, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase" }}>➕ Add New Student</div>
                  <div style={{ display: "flex", gap: 9, flexWrap: "wrap", flexDirection: isMobile ? "column" : "row" }}>
                    <input placeholder="Full name *" value={nName} onChange={e => setNName(e.target.value)} onKeyDown={e => e.key === "Enter" && addStudent()} style={{ ...inp({ flex: 1, minWidth: 140 }) }}/>
                    <input placeholder="Mobile number * (unique ID)" value={nMobile} onChange={e => setNMobile(e.target.value.replace(/\D/g, ""))} onKeyDown={e => e.key === "Enter" && addStudent()} maxLength={15} style={{ ...inp({ flex: 1, minWidth: 160 }) }}/>
                    <button onClick={addStudent} style={{ ...btn({ background: "linear-gradient(135deg,#6C63FF,#FF6584)", color: "#fff", padding: "11px 18px" }) }}>+ Add</button>
                  </div>
                  <div style={{ marginTop: 7, fontSize: 10, color: "rgba(255,255,255,.2)" }}>📌 Mobile = unique student ID. Duplicates are blocked automatically.</div>
                </div>
              </div>
            )}

            {/* ── CATEGORIES ── */}
            {tab === "categories" && (
              <div>
                <div style={{ marginBottom: 14, fontSize: 13, color: "rgba(255,255,255,.4)", lineHeight: 1.6 }}>
                  Categories define how points are tracked. Each student's score is broken down by category. You can rename, recolor, add, or remove them.
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 10, marginBottom: 20 }}>
                  {D.categories.map(cat => (
                    <div key={cat.id} style={{ ...card({ padding: 16, border: `1px solid ${cat.color}33`, background: `${cat.color}0a` }), position: "relative" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                        <div style={{ width: 40, height: 40, borderRadius: 12, background: `${cat.color}22`, border: `2px solid ${cat.color}55`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>{cat.icon || "📌"}</div>
                        <div style={{ flex: 1 }}>
                          <input value={cat.name} onChange={e => upd(p => ({ ...p, categories: p.categories.map(c => c.id === cat.id ? { ...c, name: e.target.value } : c) }))}
                            style={{ ...inp({ width: "100%", boxSizing: "border-box", padding: "6px 10px", fontSize: 14, fontWeight: 800, background: "rgba(255,255,255,.06)", border: `1px solid ${cat.color}44` }) }}/>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10, flexWrap: "wrap" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ fontSize: 11, color: "rgba(255,255,255,.35)" }}>Color:</span>
                          <input type="color" value={cat.color} onChange={e => upd(p => ({ ...p, categories: p.categories.map(c => c.id === cat.id ? { ...c, color: e.target.value } : c) }))}
                            style={{ width: 32, height: 32, borderRadius: 7, border: "none", cursor: "pointer", padding: 0 }}/>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ fontSize: 11, color: "rgba(255,255,255,.35)" }}>Icon:</span>
                          <input value={cat.icon || "📌"} onChange={e => upd(p => ({ ...p, categories: p.categories.map(c => c.id === cat.id ? { ...c, icon: e.target.value } : c) }))}
                            style={{ ...inp({ width: 54, padding: "5px 8px", fontSize: 18, textAlign: "center", background: "rgba(255,255,255,.06)", border: `1px solid ${cat.color}44` }) }}/>
                        </div>
                        <div style={{ marginLeft: "auto", padding: "3px 10px", borderRadius: 20, background: `${cat.color}22`, color: cat.color, fontSize: 11, fontWeight: 700, border: `1px solid ${cat.color}33` }}>
                          {D.students.reduce((s, st) => s + (st.categoryPoints?.[cat.id] || 0), 0)} pts
                        </div>
                      </div>
                      <button onClick={() => setConfirmAction({
                        icon: "🏷️",
                        title: `Remove "${cat.name}"?`,
                        message: `The "${cat.name}" category will be deleted and all its points will be removed from every student. This cannot be undone.`,
                        confirmLabel: "Yes, Remove Category",
                        confirmColor: "#e74c3c",
                        onConfirm: () => delCat(cat.id)
                      })} style={{ ...btn({ background: "rgba(255,107,107,.09)", border: "1px solid rgba(255,107,107,.22)", color: "#FF6B6B", padding: "6px 12px", width: "100%", fontSize: 12 }) }}>🗑 Remove Category</button>
                    </div>
                  ))}
                </div>
                <div style={{ ...card({ padding: 18, border: "2px dashed rgba(108,99,255,.3)" }) }}>
                  <div style={{ fontSize: 10, color: "rgba(255,255,255,.28)", marginBottom: 12, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase" }}>➕ New Category</div>
                  <div style={{ display: "flex", gap: 9, alignItems: "center", flexWrap: "wrap" }}>
                    <input placeholder="Category name…" value={nCatName} onChange={e => setNCatName(e.target.value)} onKeyDown={e => e.key === "Enter" && addCat()} style={{ ...inp({ flex: 1, minWidth: 150 }) }}/>
                    <input placeholder="icon" value={nCatIcon} onChange={e => setNCatIcon(e.target.value)} style={{ ...inp({ width: 52, padding: "11px 8px", fontSize: 18, textAlign: "center" }) }}/>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 11, color: "rgba(255,255,255,.35)" }}>Color:</span>
                      <input type="color" value={nCatColor} onChange={e => setNCatColor(e.target.value)} style={{ width: 34, height: 34, borderRadius: 7, border: "none", cursor: "pointer", padding: 0 }}/>
                    </div>
                    <button onClick={addCat} style={{ ...btn({ background: "linear-gradient(135deg,#6C63FF,#FF9F43)", color: "#fff", padding: "11px 18px" }) }}>+ Add</button>
                  </div>
                </div>
              </div>
            )}

            {/* ── SMS ── */}
            {tab === "sms" && (
              <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fit,minmax(300px,1fr))", gap: 16 }}>
                <div style={{ ...card({ padding: 22 }) }}>
                  <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 16 }}>📱 Send SMS to Students</div>
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: 10, color: "rgba(255,255,255,.28)", marginBottom: 8, letterSpacing: 2, textTransform: "uppercase" }}>Recipients</div>
                    <div style={{ display: "flex", gap: 8 }}>
                      {[["all","All Students"], ["mobile","Has Mobile"]].map(([v, label]) => (
                        <button key={v} onClick={() => setSmsTarget(v)} style={{ flex: 1, padding: "9px", borderRadius: 10, cursor: "pointer", fontWeight: 700, fontSize: 12, transition: "all .18s", border: `2px solid ${smsTarget === v ? "#FF9F43" : "rgba(255,255,255,.1)"}`, background: smsTarget === v ? "rgba(255,159,67,.2)" : "transparent", color: smsTarget === v ? "#FF9F43" : "rgba(255,255,255,.4)" }}>
                          {label} ({D.students.length})
                        </button>
                      ))}
                    </div>
                  </div>
                  <div style={{ marginBottom: 14 }}>
                    <textarea placeholder={"Type your SMS message here…\n\nE.g.:\nHi! Class tomorrow at 10AM.\nCheck the dashboard for updates."}
                      value={smsBody} onChange={e => setSmsBody(e.target.value)} rows={5}
                      style={{ ...inp({ width: "100%", boxSizing: "border-box", resize: "vertical", lineHeight: 1.6 }) }}/>
                    <div style={{ fontSize: 10, color: smsBody.length > 160 ? "#FF6B6B" : "rgba(255,255,255,.3)", marginTop: 4, textAlign: "right" }}>{smsBody.length} chars {smsBody.length > 160 ? "⚠️ may split into multiple SMS" : ""}</div>
                  </div>
                  <button onClick={sendSms} style={{ ...btn({ width: "100%", padding: 12, background: "linear-gradient(135deg,#FF9F43,#FF6584)", color: "#fff", fontSize: 14, boxShadow: "0 4px 14px rgba(255,159,67,.3)" }) }}>
                    📱 Send SMS to {D.students.length} Students
                  </button>
                  <div style={{ marginTop: 10, fontSize: 11, color: "rgba(255,255,255,.28)", lineHeight: 1.6 }}>
                    • For 1 student: opens SMS app directly<br/>
                    • For multiple: copies all numbers + message to clipboard for bulk SMS tools
                  </div>
                </div>
                <div style={{ ...card({ padding: 22 }) }}>
                  <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 14, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>📬 Sent History</span>
                    {D.smsSent.length > 0 && <button onClick={() => upd({ smsSent: [] })} style={{ ...btn({ background: "rgba(255,107,107,.1)", border: "1px solid rgba(255,107,107,.25)", color: "#FF6B6B", padding: "5px 10px", fontSize: 11 }) }}>Clear</button>}
                  </div>
                  {D.smsSent.length === 0 ? (
                    <div style={{ textAlign: "center", padding: 40, color: "rgba(255,255,255,.22)" }}><div style={{ fontSize: 36, marginBottom: 8 }}>📭</div>No messages yet</div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 7, maxHeight: 360, overflowY: "auto" }}>
                      {D.smsSent.map(m => (
                        <div key={m.id} style={{ ...card({ padding: "11px 13px", borderRadius: 10 }) }}>
                          <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 4 }}>
                            <span style={{ fontSize: 14 }}>📱</span>
                            <span style={{ fontWeight: 700, fontSize: 12, flex: 1 }}>{m.count} students</span>
                            <span style={{ fontSize: 10, color: "rgba(255,255,255,.28)" }}>{m.ts}</span>
                          </div>
                          <div style={{ fontSize: 11, color: "rgba(255,255,255,.45)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.body}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── CONTENT HUB ── */}
            {tab === "content" && (
              <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fit,minmax(300px,1fr))", gap: 16 }}>
                <div style={{ ...card({ padding: 20, border: "2px dashed rgba(108,99,255,.3)", borderRadius: 18 }) }}>
                  <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 14 }}>➕ Add Content</div>
                  <input placeholder="Title *" value={resTitle} onChange={e => setResTitle(e.target.value)} style={{ ...inp({ width: "100%", boxSizing: "border-box", marginBottom: 11 }) }}/>
                  <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
                    {[["link","🔗 Link"],["text","📝 Text"],["file","📄 File"]].map(([v, label]) => (
                      <button key={v} onClick={() => setResType(v)} style={{ flex: 1, padding: "8px 6px", borderRadius: 9, cursor: "pointer", fontWeight: 700, fontSize: 11, border: `2px solid ${resType === v ? "#6C63FF" : "rgba(255,255,255,.1)"}`, background: resType === v ? "rgba(108,99,255,.2)" : "transparent", color: resType === v ? "#A29BFE" : "rgba(255,255,255,.38)" }}>{label}</button>
                    ))}
                  </div>
                  {resType === "link" && <input placeholder="https://…" value={resUrl} onChange={e => setResUrl(e.target.value)} style={{ ...inp({ width: "100%", boxSizing: "border-box", marginBottom: 11 }) }}/>}
                  {resType === "text" && <textarea placeholder="Content…" value={resText} onChange={e => setResText(e.target.value)} rows={4} style={{ ...inp({ width: "100%", boxSizing: "border-box", resize: "vertical", lineHeight: 1.6, marginBottom: 11 }) }}/>}
                  {resType === "file" && (
                    <div style={{ marginBottom: 11 }}>
                      <input ref={resFileRef} type="file" accept=".pdf,.mp4,.doc,.docx,.ppt,.pptx,.png,.jpg" onChange={handleResFile} style={{ display: "none" }}/>
                      {resFile ? (
                        <div style={{ ...card({ padding: "10px 13px", borderRadius: 10 }), display: "flex", gap: 10, alignItems: "center" }}>
                          <span style={{ fontSize: 18 }}>📄</span>
                          <div style={{ flex: 1 }}><div style={{ fontSize: 12, fontWeight: 700 }}>{resFile.name}</div><div style={{ fontSize: 10, color: "rgba(255,255,255,.3)" }}>{resFile.mime}</div></div>
                          <button onClick={() => setResFile(null)} style={{ ...btn({ background: "rgba(255,107,107,.1)", color: "#FF6B6B", padding: "4px 8px", fontSize: 11 }) }}>✕</button>
                        </div>
                      ) : (
                        <button onClick={() => resFileRef.current.click()} style={{ ...btn({ width: "100%", padding: 12, background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.1)", color: "rgba(255,255,255,.45)" }) }}>📂 Choose File (max 5MB)</button>
                      )}
                    </div>
                  )}
                  <button onClick={addResource} style={{ ...btn({ width: "100%", padding: 12, background: "linear-gradient(135deg,#6C63FF,#FF6584)", color: "#fff" }) }}>📁 Add to Content Hub</button>
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 12 }}>📚 All Resources ({D.resources.length})</div>
                  {D.resources.length === 0 ? (
                    <div style={{ ...card({ padding: 32, textAlign: "center", color: "rgba(255,255,255,.24)" }) }}><div style={{ fontSize: 40, marginBottom: 8 }}>📂</div>No resources yet</div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {D.resources.map(r => (
                        <div key={r.id} style={{ ...card({ padding: "12px 14px", border: `1px solid ${r.published ? "rgba(0,210,211,.25)" : "rgba(255,255,255,.09)"}` }), display: "flex", gap: 11, alignItems: "center" }}>
                          <div style={{ fontSize: 18, flexShrink: 0 }}>{r.type === "link" ? "🔗" : r.type === "file" ? "📄" : "📝"}</div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.title}</div>
                            <div style={{ fontSize: 10, color: "rgba(255,255,255,.3)" }}>{r.published ? <span style={{ color: "#00D2D3", fontWeight: 700 }}>🟢 Published</span> : <span>🔴 Draft</span>} · {r.addedAt}</div>
                          </div>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button onClick={() => upd(p => ({ ...p, resources: p.resources.map(x => x.id === r.id ? { ...x, published: !x.published } : x) }))}
                              style={{ ...btn({ background: r.published ? "rgba(255,159,67,.12)" : "rgba(0,210,211,.12)", border: `1px solid ${r.published ? "rgba(255,159,67,.3)" : "rgba(0,210,211,.3)"}`, color: r.published ? "#FF9F43" : "#00D2D3", padding: "5px 10px", fontSize: 11 }) }}>
                              {r.published ? "Unpublish" : "Publish"}
                            </button>
                            <button onClick={() => { upd(p => ({ ...p, resources: p.resources.filter(x => x.id !== r.id) })); say("Removed", "info"); }}
                              style={{ ...btn({ background: "rgba(255,107,107,.09)", border: "1px solid rgba(255,107,107,.22)", color: "#FF6B6B", padding: "5px 10px", fontSize: 11 }) }}>🗑</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── IMPORT / REMOVE ── */}
            {tab === "import" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

                {/* ── Import ── */}
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fit,minmax(300px,1fr))", gap: 16 }}>
                  <div>
                    <div style={{ ...card({ padding: 22, textAlign: "center", marginBottom: 12, border: "2px dashed rgba(108,99,255,.35)", borderRadius: 18 }) }}>
                      <div style={{ fontSize: 42, marginBottom: 12 }}>📥</div>
                      <div style={{ fontWeight: 900, fontSize: 17, marginBottom: 7 }}>Bulk Import Students</div>
                      <div style={{ color: "rgba(255,255,255,.4)", fontSize: 12, marginBottom: 18, lineHeight: 1.6 }}>
                        Upload Excel / CSV with columns: <strong>Name</strong> & <strong>Mobile</strong>.<br/>Existing mobiles are skipped. You'll confirm before import.
                      </div>
                      <input ref={impRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleImport} style={{ display: "none" }}/>
                      <button onClick={() => impRef.current.click()} style={{ ...btn({ background: "linear-gradient(135deg,#6C63FF,#4ECDC4)", color: "#fff", padding: "12px 24px", fontSize: 14, borderRadius: 12, boxShadow: "0 4px 14px rgba(108,99,255,.4)" }) }}>📂 Choose File</button>
                    </div>
                    {impResult && (
                      <div style={{ ...card({ padding: 16, background: "rgba(0,210,211,.06)", border: "1px solid rgba(0,210,211,.22)" }) }}>
                        <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 10, color: "#00D2D3" }}>✅ Import Complete</div>
                        <div style={{ display: "flex", gap: 10 }}>
                          {[["Total", impResult.total, "#A29BFE"], ["Added", impResult.added, "#4ECDC4"], ["Skipped", impResult.skipped, "#FFD700"]].map(([l, v, c]) => (
                            <div key={l} style={{ flex: 1, textAlign: "center", padding: 10, background: "rgba(255,255,255,.04)", borderRadius: 9 }}>
                              <div style={{ fontSize: 22, fontWeight: 900, color: c }}>{v}</div>
                              <div style={{ fontSize: 10, color: "rgba(255,255,255,.3)", marginTop: 3 }}>{l}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <div style={{ ...card({ padding: 14, marginTop: 12 }) }}>
                      <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 8 }}>📋 Format</div>
                      <div style={{ background: "rgba(0,0,0,.3)", borderRadius: 8, padding: "9px 12px", fontFamily: "monospace", fontSize: 11, color: "#4ECDC4", lineHeight: 1.9 }}>Name,Mobile<br/>Arjun Menon,9876543210<br/>Priya Nair,9123456780</div>
                    </div>
                  </div>

                  {/* ── Bulk Remove by file ── */}
                  <div>
                    <div style={{ ...card({ padding: 22, textAlign: "center", marginBottom: 12, border: "2px dashed rgba(255,107,107,.35)", borderRadius: 18 }) }}>
                      <div style={{ fontSize: 42, marginBottom: 12 }}>🗑️</div>
                      <div style={{ fontWeight: 900, fontSize: 17, marginBottom: 7 }}>Bulk Remove via File</div>
                      <div style={{ color: "rgba(255,255,255,.4)", fontSize: 12, marginBottom: 18, lineHeight: 1.6 }}>
                        Upload a CSV with a <strong>Mobile</strong> column.<br/>You'll see who will be removed before confirming.
                      </div>
                      <input ref={remRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleBulkRemove} style={{ display: "none" }}/>
                      <button onClick={() => remRef.current.click()} style={{ ...btn({ background: "linear-gradient(135deg,#FF6B6B,#FF9F43)", color: "#fff", padding: "12px 24px", fontSize: 14, borderRadius: 12, boxShadow: "0 4px 14px rgba(255,107,107,.3)" }) }}>📂 Choose Remove File</button>
                      <div style={{ marginTop: 10, color: "rgba(255,255,255,.2)", fontSize: 11 }}>Removed students go to Trash — restorable anytime.</div>
                    </div>
                    {remResult && (
                      <div style={{ ...card({ padding: 16, background: "rgba(255,107,107,.06)", border: "1px solid rgba(255,107,107,.22)", marginBottom: 12 }) }}>
                        <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 10, color: "#FF6B6B" }}>🗑️ Bulk Remove Complete</div>
                        <div style={{ display: "flex", gap: 10 }}>
                          {[["Removed", remResult.removed, "#FF6B6B"], ["Not Found", remResult.notFound, "rgba(255,255,255,.4)"]].map(([l, v, c]) => (
                            <div key={l} style={{ flex: 1, textAlign: "center", padding: 10, background: "rgba(255,255,255,.04)", borderRadius: 9 }}>
                              <div style={{ fontSize: 22, fontWeight: 900, color: c }}>{v}</div>
                              <div style={{ fontSize: 10, color: "rgba(255,255,255,.3)", marginTop: 3 }}>{l}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <div style={{ ...card({ padding: 14 }) }}>
                      <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 8 }}>📋 Remove Format</div>
                      <div style={{ background: "rgba(0,0,0,.3)", borderRadius: 8, padding: "9px 12px", fontFamily: "monospace", fontSize: 11, color: "#FF6B6B", lineHeight: 1.9 }}>Mobile<br/>9876543210<br/>9123456780</div>
                    </div>
                  </div>
                </div>

                {/* ── Remove by Single Mobile ── */}
                <div style={{ ...card({ padding: 20, border: "1px solid rgba(255,159,67,.28)", background: "rgba(255,159,67,.05)" }) }}>
                  <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 4 }}>📱 Remove Student by Mobile Number</div>
                  <div style={{ fontSize: 12, color: "rgba(255,255,255,.38)", marginBottom: 14 }}>Enter the exact mobile number to find and remove that student.</div>
                  <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
                    <input
                      placeholder="Enter mobile number…"
                      value={singleRemMobile}
                      onChange={e => setSingleRemMobile(e.target.value.replace(/\D/g, ""))}
                      maxLength={15}
                      onKeyDown={e => {
                        if (e.key === "Enter") {
                          const s = D.students.find(x => x.mobile === singleRemMobile.trim());
                          if (!s) { say("No student found with that mobile", "error"); return; }
                          setGateAction({ label: `remove ${s.name} to trash`, onConfirm: () => { delStudent(s.id); setSingleRemMobile(""); } });
                        }
                      }}
                      style={{ ...inp({ flex: 1, minWidth: 200 }) }}
                    />
                    <button onClick={() => {
                      const s = D.students.find(x => x.mobile === singleRemMobile.trim());
                      if (!s) { say("No student found with that mobile", "error"); return; }
                      setGateAction({ label: `remove ${s.name} to trash`, onConfirm: () => { delStudent(s.id); setSingleRemMobile(""); } });
                    }} style={{ ...btn({ background: "linear-gradient(135deg,#FF9F43,#FF6B6B)", color: "#fff", padding: "11px 22px" }) }}>🔍 Find & Remove</button>
                  </div>
                </div>

                {/* ── Remove All Students ── */}
                <div style={{ ...card({ padding: 20, border: "1px solid rgba(255,107,107,.35)", background: "rgba(255,107,107,.06)" }) }}>
                  <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 4, color: "#FF6B6B" }}>⚠️ Remove All Students</div>
                  <div style={{ fontSize: 12, color: "rgba(255,255,255,.38)", marginBottom: 14 }}>This will move every student to Trash. Their data is preserved and restorable.</div>
                  <button onClick={() => {
                    if (!D.students.length) { say("No students to remove", "warn"); return; }
                    setConfirmAction({
                      message: `You are about to remove ALL ${D.students.length} students and move them to Trash. This can be undone from the Trash tab. Are you sure?`,
                      onConfirm: () => {
                        const ts = mkTs();
                        upd(p => ({ ...p, students: [], deleted: [...p.students.map(s => ({ ...s, deletedAt: ts })), ...p.deleted] }));
                        log(`Removed all ${D.students.length} students`);
                        say(`🗑 All students moved to Trash`, "warn");
                      }
                    });
                  }} style={{ ...btn({ background: "rgba(255,107,107,.18)", border: "1px solid rgba(255,107,107,.4)", color: "#FF6B6B", padding: "11px 22px", fontSize: 13 }) }}>🗑 Remove All Students</button>
                </div>

              </div>
            )}


            {/* ── BULK MARKS ── */}
            {tab === "bulkmarks" && (
              <div>

                {/* ── HOW IT WORKS ── */}
                <div style={{ ...card({ padding: 16, marginBottom: 16, background: "rgba(108,99,255,.07)", border: "1px solid rgba(108,99,255,.22)", borderRadius: 14 }) }}>
                  <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 10 }}>📋 How Multi-Category Upload Works</div>
                  <div style={{ fontSize: 12, color: "rgba(255,255,255,.5)", lineHeight: 1.8 }}>
                    1. Your Excel/CSV must have a <strong style={{ color: "#A29BFE" }}>Mobile</strong> column and <strong style={{ color: "#A29BFE" }}>one column per category</strong> (column header = category name).<br/>
                    2. Upload the file — the dashboard auto-matches column names to categories.<br/>
                    3. A <strong style={{ color: "#4ECDC4" }}>preview</strong> shows exactly what will change before anything is applied.<br/>
                    4. Marks are <strong style={{ color: "#FF9F43" }}>SET (replaced)</strong> — not added on top. E.g. Physics: 5 → 10 means Physics becomes 10.
                  </div>
                  <div style={{ marginTop: 12, padding: "8px 14px", borderRadius: 8, background: "rgba(0,0,0,.25)", fontFamily: "monospace", fontSize: 11, color: "#4ECDC4", lineHeight: 2 }}>
                    Name, Mobile, Physics, Chemistry, Language, Ai and Digital tech, Applied Mechanics, Quiz<br/>
                    Adhi, 8129951468, 5, 6, 6, 6, 6, 6
                  </div>
                </div>

                {/* ── UPLOAD ZONE ── */}
                <div style={{ ...card({ padding: 26, textAlign: "center", marginBottom: 16, border: "2px dashed rgba(108,99,255,.5)", borderRadius: 18 }) }}>
                  <div style={{ fontSize: 44, marginBottom: 12 }}>📂</div>
                  <div style={{ fontWeight: 900, fontSize: 18, marginBottom: 8 }}>Upload Marks Sheet</div>
                  <div style={{ color: "rgba(255,255,255,.45)", fontSize: 13, marginBottom: 20, lineHeight: 1.7, maxWidth: 480, margin: "0 auto 20px" }}>
                    Upload your Excel or CSV file. Column headers matching category names will be auto-detected.<br/>
                    A preview will appear before any marks are changed.
                  </div>
                  <input ref={bulkMarksRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleBulkMarks} style={{ display: "none" }}/>
                  <button onClick={() => { setBulkMarksPreview(null); setBulkMarksResult(null); bulkMarksRef.current.click(); }}
                    style={{ ...btn({ background: "linear-gradient(135deg,#6C63FF,#4ECDC4)", color: "#fff", padding: "13px 30px", fontSize: 15, borderRadius: 12, boxShadow: "0 4px 16px rgba(108,99,255,.4)" }) }}>
                    📂 Choose Excel / CSV File
                  </button>
                  <div style={{ marginTop: 12, color: "rgba(255,255,255,.28)", fontSize: 11 }}>Supported: .xlsx · .xls · .csv · Google Sheets (download as CSV)</div>
                </div>

                {/* ── PREVIEW ── */}
                {bulkMarksPreview && (
                  <div style={{ ...card({ padding: 20, marginBottom: 16, border: "1px solid rgba(108,99,255,.3)" }) }}>
                    <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 4, color: "#A29BFE" }}>📋 Preview — Review Before Applying</div>
                    <div style={{ fontSize: 12, color: "rgba(255,255,255,.4)", marginBottom: 14 }}>
                      Matched categories: {bulkMarksPreview.matchedColNames.map((n, i) => (
                        <span key={i} style={{ marginLeft: 6, padding: "2px 8px", borderRadius: 10, background: "rgba(108,99,255,.2)", color: "#A29BFE", fontWeight: 700 }}>{n}</span>
                      ))}
                    </div>

                    {/* Stats bar */}
                    <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
                      {[
                        ["Will Update", bulkMarksPreview.previewRows.length, "#4ECDC4"],
                        ["Not in Dashboard", bulkMarksPreview.notFound, "#FF9F43"],
                        ["Duplicate Mobiles", bulkMarksPreview.dupMobiles.length, "#FF6B6B"],
                        ["Total Rows", bulkMarksPreview.totalRows, "#A29BFE"],
                      ].map(([l, v, c]) => (
                        <div key={l} style={{ flex: 1, minWidth: 80, textAlign: "center", padding: "10px 6px", background: "rgba(255,255,255,.04)", borderRadius: 9, border: "1px solid rgba(255,255,255,.07)" }}>
                          <div style={{ fontSize: 20, fontWeight: 900, color: c }}>{v}</div>
                          <div style={{ fontSize: 10, color: "rgba(255,255,255,.35)", marginTop: 2 }}>{l}</div>
                        </div>
                      ))}
                    </div>

                    {/* Duplicate warning */}
                    {bulkMarksPreview.dupMobiles.length > 0 && (
                      <div style={{ padding: "10px 14px", borderRadius: 9, background: "rgba(255,107,107,.08)", border: "1px solid rgba(255,107,107,.25)", marginBottom: 14 }}>
                        <div style={{ fontWeight: 700, fontSize: 12, color: "#FF6B6B", marginBottom: 6 }}>⚠️ Duplicate mobiles in file (skipped):</div>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          {bulkMarksPreview.dupMobiles.map(mob => {
                            const owner = D.students.find(s => s.mobile === mob);
                            return <span key={mob} style={{ padding: "2px 9px", borderRadius: 20, fontSize: 11, fontWeight: 700, background: "rgba(255,107,107,.15)", color: "#FF9F43", border: "1px solid rgba(255,107,107,.3)" }}>{mob}{owner ? ` (${owner.name})` : " — not registered"}</span>;
                          })}
                        </div>
                      </div>
                    )}

                    {/* Per-student preview table */}
                    {bulkMarksPreview.previewRows.length > 0 && (
                      <div style={{ maxHeight: 320, overflowY: "auto", marginBottom: 16 }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                          <thead>
                            <tr style={{ borderBottom: "1px solid rgba(255,255,255,.1)" }}>
                              <th style={{ textAlign: "left", padding: "6px 10px", color: "rgba(255,255,255,.4)", fontWeight: 700, fontSize: 11 }}>Student</th>
                              {bulkMarksPreview.matchedColNames.map(n => (
                                <th key={n} style={{ textAlign: "center", padding: "6px 10px", color: "rgba(255,255,255,.4)", fontWeight: 700, fontSize: 11 }}>{n}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {bulkMarksPreview.previewRows.map(({ student, changes }) => (
                              <tr key={student.id} style={{ borderBottom: "1px solid rgba(255,255,255,.05)" }}>
                                <td style={{ padding: "8px 10px", fontWeight: 700, color: "#fff" }}>
                                  <div>{student.name}</div>
                                  <div style={{ fontSize: 10, color: "rgba(255,255,255,.3)" }}>{student.mobile}</div>
                                </td>
                                {bulkMarksPreview.matchedColNames.map(colName => {
                                  const change = changes.find(ch => ch.cat.name === colName);
                                  if (!change) return <td key={colName} style={{ textAlign: "center", padding: "8px 10px", color: "rgba(255,255,255,.25)" }}>—</td>;
                                  const same = change.diff === 0;
                                  const up = change.diff > 0;
                                  return (
                                    <td key={colName} style={{ textAlign: "center", padding: "8px 10px" }}>
                                      <span style={{ color: "rgba(255,255,255,.4)", fontSize: 10 }}>{change.oldVal}</span>
                                      <span style={{ margin: "0 4px", color: "rgba(255,255,255,.25)" }}>→</span>
                                      <span style={{ fontWeight: 700, color: same ? "rgba(255,255,255,.5)" : up ? "#4ECDC4" : "#FF6B6B" }}>{change.newVal}</span>
                                      {!same && <span style={{ fontSize: 9, color: up ? "#4ECDC4" : "#FF6B6B", marginLeft: 3 }}>({up ? "+" : ""}{change.diff})</span>}
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* Apply button */}
                    <div style={{ display: "flex", gap: 10 }}>
                      <button onClick={() => setBulkMarksPreview(null)}
                        style={{ ...btn({ flex: 1, background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)", color: "rgba(255,255,255,.4)" }) }}>
                        Cancel
                      </button>
                      <button onClick={() => setConfirmAction({
                          icon: "📋",
                          title: "Apply Marks?",
                          message: `This will SET (replace) marks for ${bulkMarksPreview.previewRows.length} student${bulkMarksPreview.previewRows.length > 1 ? "s" : ""} across ${bulkMarksPreview.matchedColNames.length} category/categories. Old marks for matched columns will be overwritten.`,
                          confirmLabel: "Yes, Apply Now",
                          confirmColor: "#6C63FF",
                          onConfirm: applyBulkMarks,
                        })}
                        style={{ ...btn({ flex: 2, background: "linear-gradient(135deg,#6C63FF,#4ECDC4)", color: "#fff", padding: "12px", fontSize: 14, boxShadow: "0 4px 14px rgba(108,99,255,.4)" }) }}>
                        ✅ Apply {bulkMarksPreview.previewRows.length} Updates
                      </button>
                    </div>
                  </div>
                )}

                {/* ── RESULT ── */}
                {bulkMarksResult && (
                  <div style={{ ...card({ padding: 18, marginBottom: 16, background: "rgba(78,205,196,.07)", border: "1px solid rgba(78,205,196,.25)" }) }}>
                    <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 12, color: "#4ECDC4" }}>✅ Marks Applied Successfully</div>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: bulkMarksResult.dupMobiles?.length > 0 ? 14 : 0 }}>
                      {[["Updated", bulkMarksResult.updated, "#4ECDC4"], ["Not Found", bulkMarksResult.notFound, "#FF9F43"], ["Duplicates Skipped", bulkMarksResult.dupMobiles?.length || 0, "#FF6B6B"]].map(([l, v, c]) => (
                        <div key={l} style={{ flex: 1, minWidth: 80, textAlign: "center", padding: "12px 8px", background: "rgba(255,255,255,.04)", borderRadius: 9, border: "1px solid rgba(255,255,255,.07)" }}>
                          <div style={{ fontSize: 22, fontWeight: 900, color: c }}>{v}</div>
                          <div style={{ fontSize: 10, color: "rgba(255,255,255,.35)", marginTop: 3 }}>{l}</div>
                        </div>
                      ))}
                    </div>
                    <button onClick={() => setBulkMarksResult(null)} style={{ ...btn({ marginTop: 12, background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)", color: "rgba(255,255,255,.38)", width: "100%" }) }}>Dismiss</button>
                  </div>
                )}

                {/* ── CLEAR ALL MARKS ── */}
                <div style={{ ...card({ padding: 20, border: "1px solid rgba(255,107,107,.2)", background: "rgba(255,107,107,.04)", borderRadius: 14 }) }}>
                  <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 8, color: "#FF6B6B" }}>⚠️ Clear All Marks</div>
                  <div style={{ fontSize: 12, color: "rgba(255,255,255,.4)", lineHeight: 1.7, marginBottom: 14 }}>
                    This will wipe <strong>every student's marks</strong> across <strong>all categories</strong> and reset all totals to 0. The leaderboard will also be hidden. This action cannot be undone.
                  </div>
                  <button onClick={() => setConfirmAction({
                      icon: "🗑️",
                      title: "Clear ALL Marks?",
                      message: `Every student's marks and points will be reset to zero across all categories. The leaderboard will be hidden. This CANNOT be undone.`,
                      confirmLabel: "Yes, Clear Everything",
                      confirmColor: "#e74c3c",
                      onConfirm: () => setGateAction({
                        label: "clear all marks for every student",
                        onConfirm: () => {
                          upd(p => ({ ...p, students: p.students.map(s => ({ ...s, points: 0, categoryPoints: {}, history: [] })), released: false }));
                          log("All marks cleared");
                          say("🗑 All marks cleared", "warn");
                        }
                      })
                    })}
                    style={{ ...btn({ background: "rgba(255,107,107,.15)", border: "1px solid rgba(255,107,107,.4)", color: "#FF6B6B", padding: "12px 24px", fontSize: 14 }) }}>
                    🗑️ Clear All Marks
                  </button>
                </div>

              </div>
            )}

            {/* ── ANALYTICS ── */}
            {tab === "analytics" && (
              <div>
                {D.students.length === 0 ? <div style={{ textAlign: "center", padding: 60, color: "rgba(255,255,255,.25)" }}>No data yet.</div> : (
                  <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fit,minmax(300px,1fr))", gap: 14 }}>
                    <div style={{ ...card({ padding: 20 }) }}>
                      <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 14 }}>📊 Points by Category</div>
                      {D.categories.map(cat => {
                        const total = D.students.reduce((s, st) => s + (st.categoryPoints?.[cat.id] || 0), 0);
                        const grand = D.students.reduce((s, st) => s + st.points, 0) || 1;
                        return (
                          <div key={cat.id} style={{ marginBottom: 12 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                              <span style={{ fontSize: 13, fontWeight: 700, color: cat.color }}>{cat.icon} {cat.name}</span>
                              <span style={{ fontSize: 13, fontWeight: 900 }}>{total}</span>
                            </div>
                            <div style={{ height: 8, borderRadius: 4, background: "rgba(255,255,255,.07)", overflow: "hidden" }}>
                              <div style={{ height: "100%", borderRadius: 4, width: `${total / grand * 100}%`, background: `linear-gradient(90deg,${cat.color},${cat.color}99)`, transition: "width .5s" }}/>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div style={{ ...card({ padding: 20 }) }}>
                      <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 14 }}>🏅 Top Performers</div>
                      {sorted.slice(0, 5).map((s, i) => (
                        <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                          <div style={{ fontSize: 16, width: 24 }}>{MEDALS[i] || `#${i+1}`}</div>
                          <div style={{ width: 32, height: 32, borderRadius: "50%", background: `linear-gradient(135deg,${s.color},${s.color}88)`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 11 }}>{s.avatar}</div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 12, fontWeight: 700 }}>{s.name}</div>
                            <div style={{ height: 4, borderRadius: 2, background: "rgba(255,255,255,.07)", overflow: "hidden", marginTop: 4 }}>
                              <div style={{ height: "100%", borderRadius: 2, width: `${s.points / maxPts * 100}%`, background: `linear-gradient(90deg,${s.color},${s.color}99)` }}/>
                            </div>
                          </div>
                          <div style={{ fontWeight: 900, fontSize: 16, color: i < 3 ? RC[i] : "#fff" }}>{s.points}</div>
                        </div>
                      ))}
                    </div>
                    <div style={{ ...card({ padding: 20 }) }}>
                      <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 14 }}>📈 Score Chart</div>
                      <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 90 }}>
                        {sorted.map(s => (
                          <div key={s.id} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center" }}>
                            <div style={{ width: "100%", borderRadius: "3px 3px 0 0", background: `linear-gradient(0deg,${s.color},${s.color}88)`, height: `${s.points / maxPts * 80}px`, minHeight: s.points > 0 ? 3 : 0, transition: "height .5s" }}/>
                          </div>
                        ))}
                      </div>
                      <div style={{ display: "flex", gap: 3, marginTop: 5 }}>
                        {sorted.map(s => <div key={s.id} style={{ flex: 1, textAlign: "center", fontSize: 9, color: "rgba(255,255,255,.27)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.avatar}</div>)}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── ANNOUNCE ── */}
            {tab === "announce" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ ...card({ padding: 22 }) }}>
                  <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 12 }}>📢 New Announcement</div>
                  <div style={{ fontSize: 12, color: "rgba(255,255,255,.38)", marginBottom: 14, lineHeight: 1.6 }}>Displayed as a banner on the student board. Great for class reminders, schedule changes, news.</div>
                  <textarea placeholder="E.g. 'Results updated! Next class Saturday at 10AM. Check Content Hub for materials.'"
                    value={annDraft} onChange={e => setAnnDraft(e.target.value)} rows={4}
                    style={{ ...inp({ width: "100%", boxSizing: "border-box", resize: "vertical", lineHeight: 1.6, marginBottom: 12 }) }}/>
                  <div style={{ display: "flex", gap: 10 }}>
                    <button onClick={() => {
                      if (!annDraft.trim()) { say("Write something first", "warn"); return; }
                      const newAnn = { id: uid(), text: annDraft.trim(), publishedAt: mkTs(), active: true };
                      const newHistory = [newAnn, ...annHistory];
                      setAnnHistory(newHistory);
                      saveAnnHistory(newHistory);
                      upd({ announcement: annDraft.trim() });
                      log("Announcement published");
                      setAnnDraft("");
                      say("📢 Announcement published!");
                    }}
                      style={{ ...btn({ background: "linear-gradient(135deg,#FF9F43,#FF6584)", color: "#fff", padding: "11px 22px" }) }}>💾 Publish</button>
                    <button onClick={() => setAnnDraft("")}
                      style={{ ...btn({ background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)", color: "rgba(255,255,255,.38)" }) }}>Clear</button>
                  </div>
                  {D.announcement && <div style={{ marginTop: 14, padding: "11px 18px", borderRadius: 12, background: "rgba(255,159,67,.14)", border: "1px solid rgba(255,159,67,.28)", color: "#FF9F43", fontSize: 13, fontWeight: 600 }}>🟢 Live: 📢 {D.announcement}</div>}
                </div>

                {/* Announcement History */}
                <div style={{ ...card({ padding: 22 }) }}>
                  <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 14, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>📋 Published Announcements</span>
                    <span style={{ fontSize: 11, color: "rgba(255,255,255,.28)", fontWeight: 400 }}>{annHistory.length} total</span>
                  </div>
                  {annHistory.length === 0 ? (
                    <div style={{ textAlign: "center", padding: 40, color: "rgba(255,255,255,.22)" }}><div style={{ fontSize: 36, marginBottom: 8 }}>📭</div>No announcements published yet</div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                      {annHistory.map(ann => {
                        const isLive = D.announcement === ann.text && ann.active;
                        return (
                          <div key={ann.id} style={{ ...card({ padding: "14px 16px", borderRadius: 12, border: `1px solid ${isLive ? "rgba(255,159,67,.35)" : "rgba(255,255,255,.07)"}`, background: isLive ? "rgba(255,159,67,.07)" : "rgba(255,255,255,.03)" }), display: "flex", gap: 12, alignItems: "flex-start" }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: 13, color: "#fff", fontWeight: 600, lineHeight: 1.5, marginBottom: 4 }}>{ann.text}</div>
                              <div style={{ fontSize: 10, color: "rgba(255,255,255,.28)" }}>Published: {ann.publishedAt}</div>
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 6, flexShrink: 0 }}>
                              {isLive
                                ? <span style={{ padding: "3px 10px", borderRadius: 20, background: "rgba(0,210,211,.15)", border: "1px solid rgba(0,210,211,.3)", color: "#00D2D3", fontSize: 10, fontWeight: 700, animation: "pulse 2s ease infinite" }}>🟢 LIVE</span>
                                : <button onClick={() => {
                                    upd({ announcement: ann.text });
                                    const updated = annHistory.map(a => a.id === ann.id ? { ...a, active: true } : { ...a, active: false });
                                    setAnnHistory(updated);
                                    saveAnnHistory(updated);
                                    log("Announcement re-published");
                                    say("📢 Announcement is live again!");
                                  }} style={{ ...btn({ background: "rgba(108,99,255,.15)", border: "1px solid rgba(108,99,255,.35)", color: "#A29BFE", padding: "5px 10px", fontSize: 11 }) }}>↺ Re-publish</button>
                              }
                              {isLive && (
                                <button onClick={() => {
                                  upd({ announcement: "" });
                                  const updated = annHistory.map(a => a.id === ann.id ? { ...a, active: false } : a);
                                  setAnnHistory(updated);
                                  saveAnnHistory(updated);
                                  log("Announcement unpublished");
                                  say("Announcement unpublished", "info");
                                }} style={{ ...btn({ background: "rgba(255,107,107,.1)", border: "1px solid rgba(255,107,107,.28)", color: "#FF6B6B", padding: "5px 10px", fontSize: 11 }) }}>🔕 Unpublish</button>
                              )}
                              <button onClick={() => {
                                const updated = annHistory.filter(a => a.id !== ann.id);
                                setAnnHistory(updated);
                                saveAnnHistory(updated);
                                if (isLive) { upd({ announcement: "" }); }
                                say("Removed", "info");
                              }} style={{ ...btn({ background: "rgba(255,255,255,.04)", border: "1px solid rgba(255,255,255,.1)", color: "rgba(255,255,255,.3)", padding: "5px 10px", fontSize: 11 }) }}>🗑</button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── TRASH ── */}
            {tab === "trash" && (
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
                  <div style={{ color: "rgba(255,255,255,.3)", fontSize: 12 }}>Deleted students are stored here with all their data. Restore anytime or permanently purge.</div>
                {D.deleted.length > 0 && (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button onClick={() => setConfirmAction({
                        message: `Restore all ${D.deleted.length} students from Trash back to the board?`,
                        onConfirm: () => {
                          const activeMobiles = new Set(D.students.map(s => s.mobile));
                          const canRestore = D.deleted.filter(s => !activeMobiles.has(s.mobile));
                          const skipped = D.deleted.length - canRestore.length;
                          upd(p => ({
                            ...p,
                            students: [...p.students, ...canRestore.map(({ deletedAt, ...rest }) => rest)],
                            deleted: skipped > 0 ? p.deleted.filter(s => activeMobiles.has(s.mobile)) : []
                          }));
                          log(`Restored all from trash (${canRestore.length} restored${skipped ? `, ${skipped} skipped` : ""})`);
                          say(`♻️ ${canRestore.length} restored${skipped ? `, ${skipped} skipped` : ""}`, skipped ? "warn" : "success");
                        }
                      })} style={{ ...btn({ background: "linear-gradient(135deg,rgba(78,205,196,.2),rgba(108,99,255,.2))", border: "1px solid rgba(78,205,196,.4)", color: "#4ECDC4", padding: "7px 16px" }) }}>♻️ Restore All ({D.deleted.length})</button>
                      <button onClick={() => setConfirmAction({
                        message: `Permanently delete all ${D.deleted.length} students in Trash? This cannot be undone.`,
                        onConfirm: () => setGateAction({ label: "clear entire trash", onConfirm: () => { upd(p => ({ ...p, deleted: [] })); log("Purged entire trash"); say("🗑 Trash permanently cleared", "warn"); } })
                      })} style={{ ...btn({ background: "rgba(255,107,107,.1)", border: "1px solid rgba(255,107,107,.3)", color: "#FF6B6B", padding: "7px 16px" }) }}>🗑 Purge All</button>
                    </div>
                  )}
                </div>
                {D.deleted.length === 0 ? (
                  <div style={{ textAlign: "center", padding: 60, color: "rgba(255,255,255,.2)" }}><div style={{ fontSize: 46, marginBottom: 10 }}>🗑️</div>Trash is empty</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                    {D.deleted.map(s => (
                      <div key={s.id} style={{ ...card({ padding: "12px 15px", background: "rgba(255,107,107,.04)", border: "1px solid rgba(255,107,107,.14)" }), display: "flex", alignItems: "center", gap: 11, flexWrap: "wrap", opacity: .88 }}>
                        <div style={{ width: 36, height: 36, borderRadius: "50%", background: `linear-gradient(135deg,${s.color || "#888"},${s.color || "#888"}88)`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 12 }}>{s.avatar}</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 800, fontSize: 13 }}>{s.name}</div>
                          <div style={{ fontSize: 10, color: "rgba(255,255,255,.28)" }}>📱 {s.mobile} · Had {s.points} pts</div>
                          <div style={{ fontSize: 10, color: "rgba(255,107,107,.5)", marginTop: 2 }}>Deleted: {s.deletedAt}</div>
                        </div>
                        <div style={{ display: "flex", gap: 7 }}>
                          <button onClick={() => setGateAction({ label: "restore this student", onConfirm: () => restoreStudent(s.id) })} style={{ ...btn({ background: "rgba(78,205,196,.12)", border: "1px solid rgba(78,205,196,.28)", color: "#4ECDC4", padding: "6px 12px" }) }}>♻️ Restore</button>
                          <button onClick={() => setGateAction({ label: `permanently delete ${s.name}`, onConfirm: () => { upd(p => ({ ...p, deleted: p.deleted.filter(x => x.id !== s.id) })); say("Permanently deleted", "info"); } })}
                            style={{ ...btn({ background: "rgba(255,107,107,.1)", border: "1px solid rgba(255,107,107,.25)", color: "#FF6B6B", padding: "6px 12px" }) }}>🗑 Purge</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── LOG ── */}
            {tab === "log" && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 10 }}>
                  <div style={{ fontSize: 14, fontWeight: 800 }}>🗒️ Audit Log <span style={{ fontSize: 11, color: "rgba(255,255,255,.28)", fontWeight: 400 }}>({D.auditLog.length})</span></div>
                  <button onClick={() => { upd({ auditLog: [] }); say("Log cleared", "info"); }} style={{ ...btn({ background: "rgba(255,107,107,.1)", border: "1px solid rgba(255,107,107,.24)", color: "#FF6B6B", padding: "6px 13px" }) }}>🗑 Clear</button>
                </div>
                {D.auditLog.length === 0 ? <div style={{ textAlign: "center", padding: 60, color: "rgba(255,255,255,.22)" }}>No entries yet.</div> : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {D.auditLog.map(e => (
                      <div key={e.id} style={{ ...card({ padding: "9px 13px", borderRadius: 9 }), display: "flex", gap: 12, alignItems: "center" }}>
                        <div style={{ fontSize: 10, color: "rgba(255,255,255,.24)", flexShrink: 0, minWidth: 110 }}>{e.ts}</div>
                        <div style={{ fontSize: 11, color: "rgba(255,255,255,.7)" }}>{e.act}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <style>{`
        html { -webkit-tap-highlight-color: transparent; scroll-behavior: smooth; }
        body { overscroll-behavior: none; }
        button { touch-action: manipulation; }
        input, textarea, select { font-size: 16px !important; } /* prevents iOS zoom */
        @keyframes slR{from{opacity:0;transform:translateX(-12px)}to{opacity:1;transform:none}}
        @keyframes heroPulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.08);opacity:.7}}
        @keyframes ringPulse{0%,100%{opacity:.6;transform:scale(1)}50%{opacity:.2;transform:scale(1.03)}}
        @keyframes badgeFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
        @keyframes shimmer{0%{background-position:0% center}100%{background-position:200% center}}
        @keyframes catPop{from{opacity:0;transform:translateY(8px) scale(.9)}to{opacity:1;transform:none}}
        @keyframes podUp{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
        @keyframes floatY{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
        @keyframes shk{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-7px)}40%,80%{transform:translateX(7px)}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}
        @keyframes lockPulse{0%,100%{box-shadow:0 0 0 0 rgba(231,76,60,.4)}70%{box-shadow:0 0 0 8px rgba(231,76,60,0)}}
        input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none}
        input[type=color]{-webkit-appearance:none;border-radius:7px;overflow:hidden}
        textarea{font-family:inherit}
        *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
        ::-webkit-scrollbar{width:5px}::-webkit-scrollbar-thumb{background:rgba(108,99,255,.38);border-radius:3px}
        body{-webkit-user-select:none;-moz-user-select:none;user-select:none}
        input,textarea{-webkit-user-select:text;-moz-user-select:text;user-select:text}
        @media print{body{display:none!important}}
      `}</style>
    </div>
  );
}
