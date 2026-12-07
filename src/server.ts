import "./config/redis.config.js"
import "./Workers/reservation.worker.js"
import app from "./app.js";
import config from "./config/config.js";


app.listen(config.port, () => {
  console.log(`server runnin on ${config.port}`);
});

