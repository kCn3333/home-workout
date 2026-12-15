package com.kcn333.homeworkout;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@SpringBootApplication
@EnableScheduling
@Controller
public class HomeWorkoutApplication {
    public static void main(String[] args) {
        SpringApplication.run(HomeWorkoutApplication.class, args);
    }

    @GetMapping("/")
    public String home() {
        return "index";
    }
}
