package com.campusiq.common;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ApiMapperTest {
    @Test
    void assignsExpectedGradeForMarkPercentage() {
        assertEquals("A", ApiMapper.grade(85.0, 100.0));
        assertEquals("F", ApiMapper.grade(39.0, 100.0));
    }
}
