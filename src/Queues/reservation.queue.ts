import { Queue } from "bullmq";
import redisConnection from "../config/redis.config.js";


const reservationQueue = new Queue("reservation-expiry",{
    connection:redisConnection
})
export default reservationQueue;