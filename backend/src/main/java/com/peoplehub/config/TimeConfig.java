package com.peoplehub.config;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class TimeConfig {

    /** One clock for the whole app, so time can be controlled in tests. */
    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }
}