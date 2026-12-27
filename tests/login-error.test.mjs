import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loginErrorMessage } from "../src/lib/login-error.ts";

describe("mensaje de error del login", () => {
  it("muestra el motivo real que viene en non_field_errors", () => {
    const data = { non_field_errors: ["Usuario sin asignaciones activas. Contacta al administrador."] };
    assert.equal(loginErrorMessage(data), "Usuario sin asignaciones activas. Contacta al administrador.");
  });

  it("muestra el detail del límite de intentos", () => {
    assert.equal(loginErrorMessage({ detail: "Demasiados intentos" }), "Demasiados intentos");
  });

  it("usa el genérico si la respuesta no trae mensaje o no es JSON", () => {
    assert.equal(loginErrorMessage(null), "Credenciales inválidas");
    assert.equal(loginErrorMessage({}), "Credenciales inválidas");
    assert.equal(loginErrorMessage({ non_field_errors: [] }), "Credenciales inválidas");
  });
});
