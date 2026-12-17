export function apiResponse(
  res,
  { statusCode = 200, success = true, message = 'Success', data } = {},
) {
  const body = { success, message };

  if (data !== undefined) {
    body.data = data;
  }

  return res.status(statusCode).json(body);
}
